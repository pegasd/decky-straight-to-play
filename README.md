# Straight to Play

A Decky plugin that launches games directly from the Steam Library and adds an Open Game Details option to the context menu.

The current scaffold loads a Decky panel. Library actions are pending.

## Build

Use pnpm 9.15.9.

```sh
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm run build
```

Rollup writes the plugin frontend to `dist/index.js`.
