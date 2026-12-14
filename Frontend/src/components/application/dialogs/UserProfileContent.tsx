import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { getPublicUser } from '@/api/users';
import type { PublicUser } from '@/api/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { getAvatarColors } from '@/lib/avatar-colors';
import { getInitials } from '@/lib/initials';

type ProfileState =
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'loaded'; profile: PublicUser };

export function UserProfileContent({ userId }: { userId: string }) {
    const [state, setState] = useState<ProfileState>({ status: 'loading' });

    useEffect(() => {
        let cancelled = false;

        getPublicUser(userId)
            .then((user) => {
                if (!cancelled) setState({ status: 'loaded', profile: user });
            })
            .catch((cause: unknown) => {
                if (cancelled) return;
                console.error('Could not load the public user profile.', cause);
                setState({
                    status: 'error',
                    message:
                        cause instanceof Error ? cause.message : 'Could not load user information.',
                });
            });

        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (state.status === 'loading') {
        return (
            <View className="items-center gap-2 py-8">
                <ActivityIndicator />
                <Text className="text-sm text-muted-foreground">Loading user information...</Text>
            </View>
        );
    }

    if (state.status === 'error') {
        return <Text className="py-4 text-sm text-destructive">{state.message}</Text>;
    }

    const { profile } = state;
    const name = `${profile.firstName} ${profile.lastName}`.trim();
    const initials = getInitials(name);
    const avatarColors = getAvatarColors(initials);
    const bio = profile.bio?.trim();

    return (
        <ScrollView className="max-h-80" showsVerticalScrollIndicator>
            <View className="items-center gap-3 py-4">
                <Avatar alt={`Avatar for ${name}`} className="size-16">
                    {profile.avatarUrl ? <AvatarImage source={{ uri: profile.avatarUrl }} /> : null}
                    <AvatarFallback
                        className={`${avatarColors.background} ${avatarColors.foreground}`}
                    >
                        <Text className="text-xs font-semibold">{initials}</Text>
                    </AvatarFallback>
                </Avatar>
                <Text className="text-base font-semibold">{name}</Text>
                <View className="w-full gap-2 pt-2">
                    <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        About
                    </Text>
                    <Text className="text-sm text-foreground">{bio || 'No bio added.'}</Text>
                </View>
            </View>
        </ScrollView>
    );
}
