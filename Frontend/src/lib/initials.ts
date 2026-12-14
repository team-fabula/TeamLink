export function getInitials(name: string | null | undefined) {
    const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
    const initials = words
        .slice(0, 2)
        .map((word) => Array.from(word)[0] ?? '')
        .join('')
        .toUpperCase();

    return initials || '?';
}
