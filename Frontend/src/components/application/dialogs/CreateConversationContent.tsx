import { View } from 'react-native';

import type { Conversation } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useConversationCreation } from '@/features/chat/hooks/useConversationCreation';
import { MAX_OTHER_PARTICIPANTS } from '@/features/groups/constants';
import { ParticipantPicker } from './ParticipantPicker';

export function CreateConversationContent(
{
    currentUserId,
    onClose,
    onCreated
}: {
    currentUserId: string | null;
    onClose: () => void;
    onCreated: (conversation: Conversation) => void;
}) {
  const {
    conversationType,
    groupName,
    participantSearch,
    matchingParticipants,
    selectedParticipants,
    hasSearched,
    searching,
    creating,
    searchError,
    createError,
    canCreate,
    changeParticipantSearch,
    changeConversationType,
    changeGroupName,
    toggleParticipant,
    createConversation,
  } = useConversationCreation({ currentUserId, onCreated });

  return (
    <>
      <View className="mb-4 flex-row rounded-xl bg-muted p-1">
        <Button
          variant={conversationType === 'individual' ? 'default' : 'ghost'}
          accessibilityState={{ selected: conversationType === 'individual' }}
          onPress={() => changeConversationType('individual')}
          disabled={creating}
          className="flex-1 rounded-lg"
        >
          <Text>Individual</Text>
        </Button>
        <Button
          variant={conversationType === 'group' ? 'default' : 'ghost'}
          accessibilityState={{ selected: conversationType === 'group' }}
          onPress={() => changeConversationType('group')}
          disabled={creating}
          className="flex-1 rounded-lg"
        >
          <Text>Group</Text>
        </Button>
      </View>
      {conversationType === 'group' ? (
        <Input
          accessibilityLabel="Group name"
          placeholder="Group name"
          value={groupName}
          onChangeText={changeGroupName}
          editable={!creating}
          className="mb-3 h-11 bg-card"
        />
      ) : null}
      <ParticipantPicker
        title={conversationType === 'group' ? 'Add people' : 'Choose a person'}
        search={participantSearch}
        matchingParticipants={matchingParticipants}
        selectedParticipants={selectedParticipants}
        hasSearched={hasSearched}
        searching={searching}
        searchError={searchError}
        selectionTitle={
          conversationType === 'group'
            ? `Selected people (${selectedParticipants.length})`
            : 'Person selected'
        }
        disabled={creating}
        onSearchChange={changeParticipantSearch}
        onToggle={toggleParticipant}
      />
      {conversationType === 'group' && selectedParticipants.length > MAX_OTHER_PARTICIPANTS ? (
        <Text className="mt-2 text-sm text-destructive">
          A group can have at most {MAX_OTHER_PARTICIPANTS} other people.
        </Text>
      ) : null}
      {createError ? <Text className="mt-2 text-sm text-destructive">{createError}</Text> : null}
      <View className="mt-5 flex-row justify-end gap-2">
        <Button variant="ghost" onPress={onClose} disabled={creating}>
          <Text>Cancel</Text>
        </Button>
        <Button disabled={!canCreate || creating} onPress={() => void createConversation()}>
          <Text>
            {creating
              ? 'Creating...'
              : conversationType === 'group'
                ? 'Create group'
                : 'Start chat'}
          </Text>
        </Button>
      </View>
    </>
  );
}
