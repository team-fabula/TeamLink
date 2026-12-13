import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  addParticipants,
  getConversationParticipants,
  leaveConversation,
  removeParticipant,
  setParticipantRole,
} from '@/api/conversations';
import type { Conversation, Participant, PublicUser } from '@/api/types';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { colors, fontSize, spacing } from '@/theme';
import { GroupDialog } from './GroupDialog';
import { UserPicker } from './UserPicker';

const MAX_ADDED_AT_ONCE = 50; // the backend rejects more than 50 people in one request

interface GroupSettingsDialogProps {
  conversation: Conversation;
  currentUserId: string | null;
  onClose: () => void;
  onLeft: (conversationId: string) => void;
  onParticipantsChanged: (participants: Participant[]) => void; // lets the chat refresh sender names
}

// Members of one group. Everyone can leave; admins can also add and remove people and set admins.
export function GroupSettingsDialog({
  conversation,
  currentUserId,
  onClose,
  onLeft,
  onParticipantsChanged,
}: GroupSettingsDialogProps) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null); // a user id, or 'add' / 'leave'
  const [actionError, setActionError] = useState<string | null>(null);
  const [toAdd, setToAdd] = useState<PublicUser[]>([]);

  const me = participants.find((participant) => participant.userId === currentUserId);
  const isAdmin = (me?.role ?? conversation.role) === 'ADMIN';
  const busy = busyId !== null;

  async function load() {
    const list = await getConversationParticipants(conversation.id);
    setParticipants(list);
    onParticipantsChanged(list);
  }

  useEffect(() => {
    let cancelled = false;
    getConversationParticipants(conversation.id)
      .then((list) => {
        if (cancelled) return;
        setParticipants(list);
        onParticipantsChanged(list);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setLoadError(cause instanceof Error ? cause.message : 'Could not load the members.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // The callback comes from the parent and changes every render; only reload for a new group.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id]);

  // Runs one change, then reloads the member list so the screen matches the server.
  async function run(id: string, change: () => Promise<void>, failure: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await change();
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : failure);
    } finally {
      setBusyId(null);
    }
  }

  function toggleToAdd(user: PublicUser) {
    setToAdd((current) =>
      current.some((item) => item.id === user.id)
        ? current.filter((item) => item.id !== user.id)
        : [...current, user],
    );
  }

  function addSelected() {
    if (toAdd.length === 0) {
      setActionError('Pick at least one person to add.');
      return;
    }
    if (toAdd.length > MAX_ADDED_AT_ONCE) {
      setActionError(`You can add at most ${MAX_ADDED_AT_ONCE} people at once.`);
      return;
    }
    void run(
      'add',
      async () => {
        await addParticipants(
          conversation.id,
          toAdd.map((user) => user.id),
        );
        setToAdd([]);
      },
      'Could not add the people.',
    );
  }

  async function leave() {
    setBusyId('leave');
    setActionError(null);
    try {
      await leaveConversation(conversation.id);
      onLeft(conversation.id);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not leave the group.');
      setBusyId(null);
    }
  }

  return (
    <GroupDialog title={conversation.name ?? 'Group'} onClose={onClose} closeDisabled={busy}>
      {loading ? (
        <ActivityIndicator color={colors.textMuted} />
      ) : loadError ? (
        <FormError message={loadError} />
      ) : (
        <View style={styles.list}>
          <Text style={styles.label}>Members ({participants.length})</Text>
          {participants.map((participant) => {
            const isMe = participant.userId === currentUserId;
            return (
              <View key={participant.userId} style={styles.member}>
                <View style={styles.memberText}>
                  <Text style={styles.name}>
                    {participant.firstName} {participant.lastName}
                    {isMe ? ' (you)' : ''}
                  </Text>
                  {participant.role === 'ADMIN' ? <Text style={styles.role}>Admin</Text> : null}
                </View>
                {isAdmin && !isMe ? (
                  <View style={styles.actions}>
                    <View style={styles.action}>
                      <Button
                        title={participant.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
                        loading={busyId === participant.userId}
                        disabled={busy}
                        onPress={() =>
                          void run(
                            participant.userId,
                            () =>
                              setParticipantRole(
                                conversation.id,
                                participant.userId,
                                participant.role === 'ADMIN' ? 'MEMBER' : 'ADMIN',
                              ),
                            'Could not change the role.',
                          )
                        }
                      />
                    </View>
                    <View style={styles.action}>
                      <Button
                        title="Remove"
                        disabled={busy}
                        onPress={() =>
                          void run(
                            participant.userId,
                            () => removeParticipant(conversation.id, participant.userId),
                            'Could not remove the person.',
                          )
                        }
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {isAdmin && !loading && !loadError ? (
        <View style={styles.list}>
          <Text style={styles.label}>Add people</Text>
          <UserPicker
            selected={toAdd}
            onToggle={toggleToAdd}
            excludeIds={participants.map((participant) => participant.userId)}
            disabled={busy}
          />
          <Button
            title="Add selected"
            onPress={addSelected}
            loading={busyId === 'add'}
            disabled={busy && busyId !== 'add'}
          />
        </View>
      ) : null}

      <FormError message={actionError ?? undefined} />
      <Button
        title="Leave group"
        onPress={() => void leave()}
        loading={busyId === 'leave'}
        disabled={busy && busyId !== 'leave'}
      />
    </GroupDialog>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  label: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: '600' },
  member: {
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  memberText: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  role: { color: colors.link, fontSize: fontSize.sm, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
