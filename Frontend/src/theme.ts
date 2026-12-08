// All colors and sizes in one place, so the look can be changed without touching screens.

const palette = {
  night: '#070a33', // card, darkest blue
  indigo: '#0d135c', // page
  crimson: '#e31e4d',
  orange: '#f58040',
};

export const colors = {
  background: palette.indigo,
  card: palette.night,
  track: palette.indigo, // groove behind the tab switch
  input: palette.indigo,
  border: '#27337f', // subtle blue, replaces the bright purple
  text: '#f3f1ff',
  textMuted: '#a9b2e0',
  accent: palette.crimson, // main button
  onAccent: '#ffffff',
  focus: '#7f93ff', // light blue, so it never looks like an error
  link: '#8ea2ff',
  error: '#ff7a93',
  tabActive: '#1b2788', // new, slightly lighter than the page
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const radius = { sm: 10, lg: 16 };

export const fontSize = { sm: 13, md: 16, lg: 24, xl: 28 };

export const shadow = {
  card: '0 1px 2px rgba(0, 0, 0, 0.35), 0 8px 24px rgba(21, 6, 71, 0.08)', // large and soft
  raised: '0 1px 3px rgba(21, 6, 71, 0.15)', // small, for things inside a card
};
