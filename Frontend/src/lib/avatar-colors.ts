const AVATAR_COLORS = [
  { background: 'bg-indigo-100', foreground: 'text-indigo-700' },
  { background: 'bg-violet-100', foreground: 'text-violet-700' },
  { background: 'bg-rose-100', foreground: 'text-rose-700' },
  { background: 'bg-sky-100', foreground: 'text-sky-700' },
  { background: 'bg-emerald-100', foreground: 'text-emerald-700' },
  { background: 'bg-amber-100', foreground: 'text-amber-700' },
  { background: 'bg-orange-100', foreground: 'text-orange-700' },
  { background: 'bg-cyan-100', foreground: 'text-cyan-700' },
] as const;

export function getAvatarColors(initials: string) {
  let hash = 2166136261;

  for (const character of initials.trim().toUpperCase()) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }

  return AVATAR_COLORS[(hash >>> 0) % AVATAR_COLORS.length] || AVATAR_COLORS[0];
}
