import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { ApiError } from '@/api/client';
import type { UserProfile } from '@/api/types';
import { getProfile, updateProfile } from '@/api/users';
import { Button } from '@/components/Button';
import { FormError } from '@/components/FormError';
import { TextField } from '@/components/TextField';
import { GroupDialog } from '@/features/groups/GroupDialog';
import { colors, fontSize } from '@/theme';

interface SettingsDialogProps {
  onClose: () => void;
  onSaved?: (profile: UserProfile) => void; // called after the changes reach the server
}

// Same limits as the backend (UpdateUserRequest).
const MAX_NAME = 100;
const MAX_BIO = 500;

type Field = 'firstName' | 'lastName' | 'bio';
type FieldErrors = Partial<Record<Field, string>>;

function validate(firstName: string, lastName: string, bio: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!firstName.trim()) errors.firstName = 'Enter your first name.';
  else if (firstName.trim().length > MAX_NAME) errors.firstName = `Up to ${MAX_NAME} characters.`;
  if (!lastName.trim()) errors.lastName = 'Enter your last name.';
  else if (lastName.trim().length > MAX_NAME) errors.lastName = `Up to ${MAX_NAME} characters.`;
  if (bio.trim().length > MAX_BIO) errors.bio = `Up to ${MAX_BIO} characters.`;
  return errors;
}

// Shows the signed-in user's profile and lets them change their name and bio.
export function SettingsDialog({ onClose, onSaved }: SettingsDialogProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function show(next: UserProfile) {
    setProfile(next);
    setFirstName(next.firstName);
    setLastName(next.lastName);
    setBio(next.bio ?? '');
  }

  useEffect(() => {
    let cancelled = false; // the dialog may be closed before the server answers
    getProfile()
      .then((loaded) => {
        if (!cancelled) show(loaded);
      })
      .catch((cause) => {
        if (!cancelled) {
          setLoadError(cause instanceof Error ? cause.message : 'Could not load your profile.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const changed =
    profile !== null &&
    (firstName.trim() !== profile.firstName ||
      lastName.trim() !== profile.lastName ||
      bio.trim() !== (profile.bio ?? ''));

  function edit(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setSaved(false);
      setFormError(null);
    };
  }

  async function save() {
    if (!profile) return;

    const errors = validate(firstName, lastName, bio);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setFormError(null);
    setSaved(false);
    try {
      const updated = await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        bio: bio.trim(),
      });
      show(updated);
      setSaved(true);
      onSaved?.(updated);
    } catch (cause) {
      // The server names invalid fields in capitals (FirstName), so ignore case.
      const invalid =
        cause instanceof ApiError
          ? Object.keys(cause.fieldErrors).map((key) => key.toLowerCase())
          : [];
      const serverErrors: FieldErrors = {};
      if (invalid.includes('firstname')) serverErrors.firstName = 'Please check your first name.';
      if (invalid.includes('lastname')) serverErrors.lastName = 'Please check your last name.';
      if (invalid.includes('bio')) serverErrors.bio = 'Please check your bio.';

      if (Object.keys(serverErrors).length > 0) setFieldErrors(serverErrors);
      else setFormError(cause instanceof Error ? cause.message : 'Could not save your changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <GroupDialog title="Settings" onClose={onClose} closeDisabled={saving}>
      {loadError ? (
        <FormError message={loadError} />
      ) : !profile ? (
        <ActivityIndicator color={colors.textMuted} />
      ) : (
        <>
          <TextField label="Email" value={profile.email} editable={false} />
          <TextField
            label="First name"
            value={firstName}
            onChangeText={edit(setFirstName)}
            error={fieldErrors.firstName}
            autoComplete="given-name"
          />
          <TextField
            label="Last name"
            value={lastName}
            onChangeText={edit(setLastName)}
            error={fieldErrors.lastName}
            autoComplete="family-name"
          />
          <TextField
            label="Bio"
            value={bio}
            onChangeText={edit(setBio)}
            error={fieldErrors.bio}
            multiline
            maxLength={MAX_BIO}
          />
          <FormError message={formError ?? undefined} />
          {saved ? <Text style={styles.saved}>Saved.</Text> : null}
          <Button title="Save" onPress={save} loading={saving} disabled={!changed} />
        </>
      )}
    </GroupDialog>
  );
}

const styles = StyleSheet.create({
  saved: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: 'center' },
});
