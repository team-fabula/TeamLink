import { Redirect, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, ActivityIndicator, Modal, ScrollView } from 'react-native';

import { logout } from '@/api/auth';
import { createPrivateConversation, getConversations } from '@/api/conversations';
import { searchUsers } from '@/api/users';
import type { Conversation, PublicUser } from '@/api/types';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { useSession } from '@/features/auth/useSession';
import { colors, fontSize, radius, spacing } from '@/theme';

export default function Home() {
  const router = useRouter();
  const session = useSession();
  const { width } = useWindowDimensions();
  const [showThread, setShowThread] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationError, setConversationError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [creatingUserId, setCreatingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isCompact = width < 760;
  const creating = creatingUserId !== null;

  useEffect(() => {
    if (session !== 'signedIn') return;

    getConversations()
      .then(setConversations)
      .catch((cause: unknown) => {
        setConversationError(
          cause instanceof Error ? cause.message : 'Could not load conversations.',
        );
      })
      .finally(() => setLoadingConversations(false));
  }, [session]);

  async function signOut() {
    await logout().catch(() => {});
    router.replace('/login');
  }

  function openCreateDialog() {
    setQuery('');
    setUsers([]);
    setHasSearched(false);
    setError(null);
    setCreateOpen(true);
  }

  async function findUsers() {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      setError('Enter a name to search.');
      return;
    }

    setSearching(true);
    setError(null);
    try {
      setUsers(await searchUsers(trimmedQuery));
      setHasSearched(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not search users.');
    } finally {
      setSearching(false);
    }
  }

  async function startConversation(user: PublicUser) {
    setCreatingUserId(user.id);
    setError(null);
    try {
      const conversation = await createPrivateConversation(user.id);
      setSelectedConversation(conversation);
      setConversations((current) => [
        conversation,
        ...current.filter((item) => item.id !== conversation.id),
      ]);
      setConversationError(null);
      setCreateOpen(false);
      setShowThread(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open the conversation.');
    } finally {
      setCreatingUserId(null);
    }
  }

  if (session === 'checking') return null;
  if (session === 'signedOut') return <Redirect href="/login" />;

  return (
    <View style={styles.page}>
      <View style={styles.workspace}>
        <View style={[styles.sidebar, isCompact && !showThread && styles.fullPane, isCompact && showThread && styles.hidden]}>
          <View style={styles.sidebarHeader}>
            <View>
              <Text style={styles.title}>Messages</Text>
              <Text style={styles.muted}>Your conversations</Text>
            </View>
            <View style={styles.signOut}>
              <Button title="Sign out" onPress={signOut} />
            </View>
          </View>
          <View style={styles.newConversationButton}>
            <Button title="Start a conversation" onPress={openCreateDialog} />
          </View>
          <ScrollView style={styles.conversationList}>
            {loadingConversations ? (
              <View style={styles.listStatus}>
                <ActivityIndicator color={colors.textMuted} />
                <Text style={styles.muted}>Loading conversations...</Text>
              </View>
            ) : conversationError ? (
              <Text style={styles.listError}>{conversationError}</Text>
            ) : conversations.length === 0 ? (
              <View style={styles.emptyList}>
                <Text style={styles.emptyTitle}>No conversations yet</Text>
                <Text style={styles.muted}>Your chats will show up here.</Text>
              </View>
            ) : (
              conversations.map((conversation) => (
                <Pressable
                  key={conversation.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setSelectedConversation(conversation);
                    setShowThread(true);
                  }}
                  style={[
                    styles.conversation,
                    selectedConversation?.id === conversation.id && styles.selectedConversation,
                  ]}
                >
                  <View style={styles.conversationText}>
                    <Text numberOfLines={1} style={styles.conversationName}>
                      {conversation.name ?? 'Conversation'}
                    </Text>
                    <Text numberOfLines={1} style={styles.preview}>
                      {conversation.lastMessage?.content ?? 'No messages yet'}
                    </Text>
                  </View>
                  {conversation.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{conversation.unreadCount}</Text>
                    </View>
                  )}
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>

        <View style={[styles.thread, isCompact && !showThread && styles.hidden, isCompact && showThread && styles.fullPane]}>
          {isCompact && (
            <Pressable onPress={() => setShowThread(false)} accessibilityRole="button" style={styles.back}>
              <Text style={styles.backText}>‹  Conversations</Text>
            </Pressable>
          )}
          <View style={styles.emptyThread}>
            <Text style={styles.threadTitle}>{selectedConversation?.name ?? 'Your messages'}</Text>
            <Text style={styles.muted}>
              {selectedConversation
                ? 'Conversation opened. The messages will appear here.'
                : 'Start a conversation to open it here.'}
            </Text>
          </View>
        </View>
      </View>

      <Modal
        visible={createOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Start a conversation</Text>
            <Text style={styles.muted}>Search by name, then choose a person.</Text>
            <TextField
              label="Find someone"
              placeholder="Name"
              value={query}
              onChangeText={(value) => {
                setQuery(value);
                setUsers([]);
                setHasSearched(false);
                setError(null);
              }}
              onSubmitEditing={findUsers}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Button title="Search" onPress={findUsers} loading={searching} />
            <FormError message={error ?? undefined} />
            {users.length > 0 ? (
              <ScrollView style={styles.results}>
                {users.map((user) => (
                  <Pressable
                    key={user.id}
                    disabled={creating}
                    accessibilityRole="button"
                    onPress={() => startConversation(user)}
                    style={styles.userResult}
                  >
                    <Text style={styles.userName}>
                      {user.firstName} {user.lastName}
                    </Text>
                    {creatingUserId === user.id ? (
                      <ActivityIndicator color={colors.textMuted} />
                    ) : null}
                  </Pressable>
                ))}
              </ScrollView>
            ) : hasSearched && !searching && query.trim() && !error ? (
              <Text style={styles.muted}>No people found. Try another name.</Text>
            ) : null}
            <Pressable
              onPress={() => setCreateOpen(false)}
              accessibilityRole="button"
              disabled={creating}
              style={styles.cancel}
            >
              <Text style={styles.backText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: spacing.md, backgroundColor: colors.background },
  workspace: {
    flex: 1,
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  sidebar: { width: 320, borderRightWidth: 1, borderRightColor: colors.border },
  sidebarHeader: {
    minHeight: 88,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
  signOut: { width: 100 },
  newConversationButton: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  conversationList: { flex: 1 },
  listStatus: { alignItems: 'center', padding: spacing.lg, gap: spacing.sm },
  listError: { color: colors.error, padding: spacing.lg, fontSize: fontSize.md },
  emptyList: { padding: spacing.lg, gap: spacing.md },
  emptyTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  conversation: {
    minHeight: 76,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectedConversation: { backgroundColor: colors.hover },
  conversationText: { flex: 1, gap: spacing.xs },
  conversationName: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  preview: { color: colors.textMuted, fontSize: fontSize.sm },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.accent,
  },
  unreadText: { color: colors.onAccent, fontSize: fontSize.sm, fontWeight: '700' },
  thread: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  emptyThread: { alignItems: 'center', gap: spacing.md },
  threadTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: '800', textAlign: 'center' },
  back: { position: 'absolute', top: spacing.md, left: spacing.md, padding: spacing.sm },
  backText: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  hidden: { display: 'none' },
  fullPane: { flex: 1, width: '100%', borderRightWidth: 0 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  dialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  dialogTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  results: { maxHeight: 280 },
  userResult: {
    minHeight: 52,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  userName: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  cancel: { alignSelf: 'flex-end', padding: spacing.sm },
});
