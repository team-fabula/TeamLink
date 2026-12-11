// All colors and sizes in one place, so the look can be changed without touching screens.

const palette = {
  night: '#0f072b',
  indigo: '#0d135c',
  crimson: '#e31e4d',
  orange: '#f58040',
};

// Screens use these names, so swapping the palette above is enough to restyle the app.
export const colors = {
  background: palette.indigo,
  card: '#0f072b', // night mixed halfway with indigo
  track: palette.night, // groove behind the tab switch
  input: palette.night,
  border: '#5f48e6', // lighter indigo, separates card from page
  text: '#f3f1ff',
  textMuted: '#b3aadb',
  accent: palette.crimson, // main button
  accentHover: '#f23a64', // main button under the mouse
  accentPressed: '#c4183f', // main button while pressed
  onAccent: '#ffffff',
  hover: 'rgba(255, 255, 255, 0.06)', // faint highlight for anything clickable
  focus: palette.crimson, // input border when focused
  link: palette.orange,
  error: '#ff7a93', // light red, crimson itself is too dark for small text
  tabActive: palette.indigo,
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const radius = { sm: 10, lg: 16 };

export const fontSize = { sm: 13, md: 16, lg: 24, xl: 28 };

export const shadow = {
  card: '0 1px 2px rgba(0, 0, 0, 0.35), 0 8px 24px rgba(21, 6, 71, 0.08)', // large and soft
  raised: '0 1px 3px rgba(21, 6, 71, 0.15)', // small, for things inside a card
};

// Colors for the soft glows behind the auth page, as "r, g, b" so each glow can set its own opacity.
export const glow = {
  blue: '60, 80, 220',
  crimson: '227, 30, 77',
  orange: '245, 128, 64',
};
