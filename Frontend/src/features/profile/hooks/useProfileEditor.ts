import { useCallback, useEffect, useState } from 'react';

import { ApiError } from '@/api/client';
import type { UserProfile } from '@/api/types';
import { getProfile, updateProfile } from '@/api/users';

export const MAX_PROFILE_NAME_LENGTH = 100;
export const MAX_PROFILE_BIO_LENGTH = 500;

type Field = 'firstName' | 'lastName' | 'bio';
type FieldErrors = Partial<Record<Field, string>>;

function validate(firstName: string, lastName: string, bio: string): FieldErrors {
    const errors: FieldErrors = {};
    if (!firstName.trim()) errors.firstName = 'Enter your first name.';
    else if (firstName.trim().length > MAX_PROFILE_NAME_LENGTH) {
        errors.firstName = `Up to ${MAX_PROFILE_NAME_LENGTH} characters.`;
    }
    if (!lastName.trim()) errors.lastName = 'Enter your last name.';
    else if (lastName.trim().length > MAX_PROFILE_NAME_LENGTH) {
        errors.lastName = `Up to ${MAX_PROFILE_NAME_LENGTH} characters.`;
    }
    if (bio.trim().length > MAX_PROFILE_BIO_LENGTH) {
        errors.bio = `Up to ${MAX_PROFILE_BIO_LENGTH} characters.`;
    }
    return errors;
}

function fieldErrorsFromApiError(cause: unknown): FieldErrors {
    const invalidFields =
        cause instanceof ApiError
            ? Object.keys(cause.fieldErrors).map((field) => field.toLowerCase())
            : [];
    const errors: FieldErrors = {};
    if (invalidFields.includes('firstname')) {
        errors.firstName = 'Please check your first name.';
    }
    if (invalidFields.includes('lastname')) {
        errors.lastName = 'Please check your last name.';
    }
    if (invalidFields.includes('bio')) errors.bio = 'Please check your bio.';
    return errors;
}

export function useProfileEditor(enabled: boolean) {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [bio, setBio] = useState('');
    const [loadError, setLoadError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const showProfile = useCallback((next: UserProfile) => {
        setProfile(next);
        setFirstName(next.firstName);
        setLastName(next.lastName);
        setBio(next.bio ?? '');
    }, []);

    useEffect(() => {
        if (!enabled) return;

        let cancelled = false;
        getProfile()
            .then((loaded) => {
                if (!cancelled) showProfile(loaded);
            })
            .catch((cause: unknown) => {
                if (!cancelled) {
                    setLoadError(cause instanceof Error ? cause.message : 'Could not load your profile.');
                }
            });
        return () => {
            cancelled = true;
        };
    }, [enabled, showProfile]);

    const changed =
        profile !== null &&
        (firstName.trim() !== profile.firstName ||
            lastName.trim() !== profile.lastName ||
            bio.trim() !== (profile.bio ?? ''));

    const edit = useCallback((setter: (value: string) => void) => {
        return (value: string) => {
            setter(value);
            setSaved(false);
            setFormError(null);
        };
    }, []);

    const handleFirstNameChange = edit(setFirstName);
    const handleLastNameChange = edit(setLastName);
    const handleBioChange = edit(setBio);

    const save = useCallback(async () => {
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
            showProfile(updated);
            setSaved(true);
        } catch (cause) {
            const serverErrors = fieldErrorsFromApiError(cause);
            if (Object.keys(serverErrors).length > 0) setFieldErrors(serverErrors);
            else {
                setFormError(cause instanceof Error ? cause.message : 'Could not save your changes.');
            }
        } finally {
            setSaving(false);
        }
    }, [bio, firstName, lastName, profile, showProfile]);

    return {
        profile,
        firstName,
        lastName,
        bio,
        loadError,
        fieldErrors,
        formError,
        saving,
        saved,
        changed,
        handleFirstNameChange,
        handleLastNameChange,
        handleBioChange,
        save,
    };
}
