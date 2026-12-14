import { Redirect } from 'expo-router';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { NavigationRail } from '@/components/application/ConversationPanels';
import { PersonAvatar } from '@/components/application/PersonAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Textarea } from '@/components/ui/textarea';
import { useSession } from '@/features/auth/useSession';
import {
    MAX_PROFILE_BIO_LENGTH,
    MAX_PROFILE_NAME_LENGTH,
    useProfileEditor,
} from '@/features/profile/hooks/useProfileEditor';
import { getInitials } from '@/lib/initials';

export default function Profile() {
    const session = useSession();
    const primary = useCSSVariable('--color-primary');
    const {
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
    } = useProfileEditor(session === 'signedIn');

    if (session === 'checking') return null;
    if (session === 'signedOut') return <Redirect href="/login" />;

    const initials = getInitials(profile ? `${profile.firstName} ${profile.lastName}` : null);

    return (
        <View className="flex-1 flex-row overflow-hidden bg-background">
            <NavigationRail className="h-full w-[64px] shrink-0 md:w-[72px]" initials={initials} />
            <ScrollView
                className="min-w-0 flex-1"
                contentContainerClassName="w-full flex-grow items-center justify-center px-5 py-8 md:px-10 md:py-12"
                keyboardShouldPersistTaps="handled"
            >
                <View className="w-full max-w-2xl gap-8">
                    <View className="gap-1">
                        <Text className="text-2xl font-semibold">My profile</Text>
                        <Text className="text-sm text-muted-foreground">
                            Manage your profile information and settings
                        </Text>
                    </View>

                    {loadError ? (
                        <Text className="text-sm text-destructive">{loadError}</Text>
                    ) : !profile ? (
                        <View className="items-center py-8">
                            <ActivityIndicator color={primary} />
                        </View>
                    ) : (
                        <>
                            <View className="flex-row items-center gap-4">
                                <PersonAvatar
                                    initials={initials}
                                    imageUrl={profile.avatarUrl}
                                    sizeClassName="size-14"
                                />
                                <View className="min-w-0 flex-1">
                                    <Text className="font-medium">
                                        {profile.firstName} {profile.lastName}
                                    </Text>
                                    <Text className="text-sm text-muted-foreground">{profile.email}</Text>
                                </View>
                            </View>

                            <View>
                                <Text className="mb-1.5 text-sm font-medium">Email</Text>
                                <Input value={profile.email} editable={false} />
                            </View>
                            <View>
                                <Text className="mb-1.5 text-sm font-medium">First name</Text>
                                <Input
                                    value={firstName}
                                    onChangeText={handleFirstNameChange}
                                    autoComplete="given-name"
                                    maxLength={MAX_PROFILE_NAME_LENGTH}
                                />
                                {fieldErrors.firstName ? (
                                    <Text className="mt-1 text-xs text-destructive">{fieldErrors.firstName}</Text>
                                ) : null}
                            </View>
                            <View>
                                <Text className="mb-1.5 text-sm font-medium">Last name</Text>
                                <Input
                                    value={lastName}
                                    onChangeText={handleLastNameChange}
                                    autoComplete="family-name"
                                    maxLength={MAX_PROFILE_NAME_LENGTH}
                                />
                                {fieldErrors.lastName ? (
                                    <Text className="mt-1 text-xs text-destructive">{fieldErrors.lastName}</Text>
                                ) : null}
                            </View>
                            <View>
                                <Text className="mb-1.5 text-sm font-medium">Bio</Text>
                                <Textarea
                                    value={bio}
                                    onChangeText={handleBioChange}
                                    maxLength={MAX_PROFILE_BIO_LENGTH}
                                    placeholder="Tell people a little about yourself."
                                />
                                {fieldErrors.bio ? (
                                    <Text className="mt-1 text-xs text-destructive">{fieldErrors.bio}</Text>
                                ) : null}
                            </View>

                            {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
                            <View className="flex-row items-center justify-between gap-3">
                                {saved ? (
                                    <Text className="text-sm text-muted-foreground">Changes saved.</Text>
                                ) : (
                                    <View />
                                )}
                                <Button disabled={!changed || saving} onPress={() => void save()}>
                                    {saving ? <ActivityIndicator size="small" color="white" /> : null}
                                    <Text>Save changes</Text>
                                </Button>
                            </View>
                        </>
                    )}
                </View>
            </ScrollView>
        </View>
    );
}
