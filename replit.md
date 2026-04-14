# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### PawMatch - Dog Dating App (`artifacts/pawmatch`)
A fully functional dating app for dogs built with Expo (React Native). Features:
- **Onboarding**: 6-step flow to create your dog's profile (owner info, name, breed, age, photo, bio & personality tags)
- **Discover**: Tinder-style swipe cards with 8 sample dogs. Swipe right to like, left to pass, up to super-like
- **Matching**: Random match algorithm (~60% chance on like). Match modal celebration screen
- **Matches**: List of all matched dogs with unread message badges
- **Chat**: Messaging interface with auto-reply simulation and quick-reply suggestions
- **Profile**: View/edit your dog's profile with stats (likes sent, matches)
- **State**: Fully persisted with AsyncStorage — profile, matches, messages survive app restarts

**Color palette**: Warm coral/salmon (#FF6B6B primary) on cream background (#FFF8F5)
**Fonts**: Inter (400/500/600/700)
**Key packages**: `@react-native-async-storage/async-storage`, `expo-image-picker`, `expo-haptics`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
