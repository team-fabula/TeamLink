import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PublicUser } from '@/api/types';
import { searchUsers } from '@/api/users';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { colors, fontSize, spacing } from '@/theme';

interface UserPickerProps {
  selected: PublicUser[];
  onToggle: (user: PublicUser) => void; // adds the person, or removes them if already selected
  excludeIds?: string[]; // people who cannot be picked (you, or people already in the group)
  disabled?: boolean;
}

const fullName = (user: PublicUser) => `${user.firstName} ${user.lastName}`;

// Search people by name and pick several of them. Used to create a group and to add people to one.
export function UserPicker({
  selected,
  onToggle,
  excludeIds = [],
  disabled = false,
}: UserPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedIds = selected.map((user) => user.id);
  const visibleResults = results.filter((user) => !excludeIds.includes(user.id));

  async function find() {
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Enter a name to search.');
      return;
    }

    setSearching(true);
    setError(null);
    try {
      setResults(await searchUsers(trimmed));
      setHasSearched(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not search users.');
    } finally {
      setSearching(false);
    }
  }

  return (
    <View style={styles.picker}>
      <TextField
        label="Find people"
        placeholder="Name"
        value={query}
        onChangeText={(value) => {
          setQuery(value);
          setResults([]);
          setHasSearched(false);
          setError(null);
        }}
        onSubmitEditing={find}
        returnKeyType="search"
        autoCorrect={false}
        editable={!disabled}
      />
      <Button title="Search" onPress={find} loading={searching} disabled={disabled} />
      <FormError message={error ?? undefined} />

      {visibleResults.map((user) => {
        const isSelected = selectedIds.includes(user.id);
        return (
          <Pressable
            key={user.id}
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => onToggle(user)}
            style={styles.row}
          >
            <Text style={styles.name}>{fullName(user)}</Text>
            <Text style={styles.action}>{isSelected ? 'Selected' : 'Add'}</Text>
          </Pressable>
        );
      })}
      {hasSearched && !searching && !error && visibleResults.length === 0 ? (
        <Text style={styles.muted}>No people found. Try another name.</Text>
      ) : null}

      {selected.length > 0 ? (
        <View style={styles.selected}>
          <Text style={styles.label}>Selected ({selected.length})</Text>
          {selected.map((user) => (
            <Pressable
              key={user.id}
              accessibilityRole="button"
              disabled={disabled}
              onPress={() => onToggle(user)}
              style={styles.row}
            >
              <Text style={styles.name}>{fullName(user)}</Text>
              <Text style={styles.action}>Remove</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: spacing.md },
  selected: { gap: spacing.xs },
  label: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: '600' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
  row: {
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  name: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  action: { color: colors.link, fontSize: fontSize.sm, fontWeight: '700' },
});
