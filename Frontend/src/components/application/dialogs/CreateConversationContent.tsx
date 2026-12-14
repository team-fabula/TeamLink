import { X } from 'lucide-react-native';
import { ActivityIndicator, Platform, Pressable, ScrollView, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import type { Conversation } from '@/api/types';
import { PersonAvatar } from '@/components/application/ConversationPanels';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useConversationCreation } from '@/features/chat/hooks/useConversationCreation';
import { MAX_OTHER_PARTICIPANTS } from '@/features/groups/constants';
import { getInitials } from '@/lib/initials';

type Props = {
  currentUserId: string | null;
  onClose: () => void;
  onCreated: (conversation: Conversation) => void;
};

function fullName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim();
}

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
  const mutedForeground = useCSSVariable('--color-muted-foreground');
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
      <Text className="mb-2 text-sm font-medium">
        {conversationType === 'group' ? 'Add people' : 'Choose a person'}
      </Text>
      <Input
        accessibilityLabel="Search people"
        placeholder="Search people by name"
        value={participantSearch}
        onChangeText={changeParticipantSearch}
        editable={!creating}
        className="mb-2 h-11 bg-card"
      />
      {participantSearch.trim() ? (
        searchError ? (
          <Text className="py-3 text-sm text-destructive">{searchError}</Text>
        ) : searching ? (
          <View className="flex-row items-center gap-2 py-3">
            <ActivityIndicator size="small" />
            <Text className="text-sm text-muted-foreground">Searching people...</Text>
          </View>
        ) : matchingParticipants.length > 0 ? (
          <ScrollView
            nativeID="preview-scroll-dialog"
            showsVerticalScrollIndicator={Platform.OS === 'web' ? undefined : false}
            showsHorizontalScrollIndicator={false}
            className="max-h-48"
          >
            {matchingParticipants.map((participant) => {
              const name = fullName(participant.firstName, participant.lastName);

              return (
                <Pressable
                  key={participant.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${name}`}
                  onPress={() => toggleParticipant(participant)}
                  className="flex-row items-center gap-3 rounded-xl px-2 py-2.5"
                >
                  <PersonAvatar initials={getInitials(name)} sizeClassName="size-9" />
                  <View className="min-w-0 flex-1">
                    <Text className="text-sm" numberOfLines={1}>
                      {name}
                    </Text>
                    {participant.bio ? (
                      <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                        {participant.bio}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : hasSearched ? (
          <Text className="py-3 text-sm text-muted-foreground">No people found</Text>
        ) : null
      ) : null}
      <View className="mt-2 border-t border-border pt-3">
        <Text className="mb-2 text-sm font-medium">
          {conversationType === 'group'
            ? `Selected people (${selectedParticipants.length})`
            : 'Person selected'}
        </Text>
        {selectedParticipants.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {selectedParticipants.map((participant) => {
              const name = fullName(participant.firstName, participant.lastName);

              return (
                <Pressable
                  key={participant.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${name}`}
                  onPress={() => toggleParticipant(participant)}
                  className="flex-row items-center gap-2 rounded-full border border-border bg-muted py-1 pl-1 pr-2"
                >
                  <PersonAvatar initials={getInitials(name)} sizeClassName="size-7" />
                  <Text className="text-xs">{name}</Text>
                  <X size={14} color={mutedForeground} />
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text className="text-sm text-muted-foreground">No people selected yet</Text>
        )}
      </View>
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
