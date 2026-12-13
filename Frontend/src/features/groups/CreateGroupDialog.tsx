import { useState } from 'react';

import { createGroupConversation } from '@/api/conversations';
import type { Conversation, PublicUser } from '@/api/types';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { GroupDialog } from './GroupDialog';
import { UserPicker } from './UserPicker';

interface CreateGroupDialogProps {
  currentUserId: string | null;
  onClose: () => void;
  onCreated: (conversation: Conversation) => void;
}

const MAX_OTHER_PARTICIPANTS = 99; // the backend rejects a group of 100 or more people

// Name a group, pick the people, create it. The creator becomes the group's admin.
export function CreateGroupDialog({ currentUserId, onClose, onCreated }: CreateGroupDialogProps) {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<PublicUser[]>([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(user: PublicUser) {
    setError(null);
    setSelected((current) =>
      current.some((item) => item.id === user.id)
        ? current.filter((item) => item.id !== user.id)
        : [...current, user],
    );
  }

  async function create() {
    if (!name.trim()) {
      setError('Enter a name for the group.');
      return;
    }
    if (selected.length === 0) {
      setError('Pick at least one person.');
      return;
    }
    if (selected.length > MAX_OTHER_PARTICIPANTS) {
      setError(`A group can have at most ${MAX_OTHER_PARTICIPANTS} other people.`);
      return;
    }

    setCreating(true);
    setError(null);
    try {
      onCreated(
        await createGroupConversation(
          name.trim(),
          selected.map((user) => user.id),
        ),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the group.');
      setCreating(false);
    }
  }

  return (
    <GroupDialog title="New group" onClose={onClose} closeDisabled={creating}>
      <TextField
        label="Group name"
        placeholder="Name"
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError(null);
        }}
        editable={!creating}
      />
      <UserPicker
        selected={selected}
        onToggle={toggle}
        excludeIds={currentUserId ? [currentUserId] : []}
        disabled={creating}
      />
      <FormError message={error ?? undefined} />
      <Button title="Create group" onPress={create} loading={creating} />
    </GroupDialog>
  );
}
