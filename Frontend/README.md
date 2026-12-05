# TeamLink Frontend

Expo (React Native) + TypeScript + Expo Router. Web is the first target, iOS / Android will come from the same codebase later.

## Requirements

- Node.js 22 LTS or newer
- npm (the repo uses `package-lock.json`)

## Run

```bash
cd Frontend
cp .env.example .env.local   
npm install
npm run web                  # browser (FOR NOW ONLY THIS IS NEEDED)
npm start                    # Expo dev menu (press w for web, a for Android, i for iOS)
```

The API must be running first. See the [Backend README](../Backend/README.md).

## Scripts

| Script                 | What it does                  |
| ---------------------- | ----------------------------- |
| `npm run web`          | Start the dev server for web  |
| `npm run lint`         | ESLint (`eslint-config-expo`) |
| `npm run typecheck`    | `tsc --noEmit`, strict mode   |
| `npm run format`       | Prettier, write               |
| `npm run format:check` | Prettier, check only (for CI) |
| `npm run build:web`    | Static web export to `dist/`  |

Run `lint`, `typecheck` and `format:check` before opening a PR.

## Structure

```
src/
  app/          Expo Router: every file here is a route (_layout.tsx wraps them)
  api/          API client, request and response types
  components/   Shared UI components
  features/     Feature code (auth, conversations, messages, ...)
  lib/          Helpers with no UI
```

Import from `src/` with the `@/` alias, e.g. `import { x } from '@/lib/x'`.

## Routing (Just how Expo Works)

Routes come from files in `src/app/` (Expo Router):

- `index.tsx` is `/`
- `login.tsx` is `/login`
- `conversations/[id].tsx` is `/conversations/<id>` (read the id with `useLocalSearchParams`)
- `_layout.tsx` wraps the routes in its folder. App-wide providers and auth redirects go in `src/app/_layout.tsx`.

Keep screens thin: put logic and components in `src/features/` and `src/components/`, and import them into the route file.

Docs: https://docs.expo.dev/router/introduction/
This site holds all Expo docs.

## Conventions (just look out for this in PR's if yall telling Claude what to do)

- TypeScript strict mode, including `noUncheckedIndexedAccess`. Avoid `any`.
- Only `EXPO_PUBLIC_*` variables reach the app, and they are visible to users. Never put secrets in them.
- Use React Native components (`View`, `Text`, `Pressable`), not HTML elements, so screens work on mobile later.
