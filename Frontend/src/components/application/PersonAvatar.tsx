import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { getAvatarColors } from '@/lib/avatar-colors';

export function PersonAvatar({
    initials,
    imageUrl,
    alt,
    className = '',
    sizeClassName = 'size-10',
}: {
    initials: string;
    imageUrl?: string | null;
    alt?: string;
    className?: string;
    sizeClassName?: string;
}) {
    const avatarColors = getAvatarColors(initials);

    return (
        <Avatar alt={alt ?? `Avatar for ${initials}`} className={sizeClassName}>
            {imageUrl ? <AvatarImage source={{ uri: imageUrl }} /> : null}
            <AvatarFallback className={avatarColors.background + ' ' + className}>
                <Text className={`text-xs font-semibold ${avatarColors.foreground}`}>{initials}</Text>
            </AvatarFallback>
        </Avatar>
    );
}
