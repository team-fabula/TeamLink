// All colors and sizes in one place, so the look can be changed without touching screens.

const palette = {
  night: '#150647',
  indigo: '#280f85',
  crimson: '#e31e4d',
};

// Screens use these names, so swapping the palette above is enough to restyle the app.
export const colors = {
  background: '#f5f4fa', // the page behind cards
  card: '#ffffff',
  track: '#edebf6', // groove behind the sign in / create account switch
  input: '#f6f5fb',
  border: '#d9d6ea',
  text: palette.night,
  textMuted: '#625c80',
  accent: palette.crimson, // main buttons and the logo
  onAccent: '#ffffff', // text on top of the accent
  focus: palette.indigo, // not the accent, so a focused input never looks like an error
  link: palette.indigo,
  error: '#b80f39', // darker crimson, readable as small text on white
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const radius = { sm: 10, lg: 16 };

export const fontSize = { sm: 13, md: 16, lg: 24, xl: 28 };

export const shadow = {
  card: '0 1px 2px rgba(21, 6, 71, 0.06), 0 8px 24px rgba(21, 6, 71, 0.08)', // large and soft
  raised: '0 1px 3px rgba(21, 6, 71, 0.15)', // small, for things inside a card
};
