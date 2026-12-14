// Lets TypeScript accept `import '../global.css'`. Expo only adds this declaration in a
// generated, git-ignored file (expo-env.d.ts), so a clean checkout (CI) does not have it.
declare module '*.css';
