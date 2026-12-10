# Straight to Play

A Decky plugin that launches games directly from the Steam Library and adds an Open Game Details option to the context menu.

The current build adds **Open Game Details** to a game tile’s **Options** menu in Gaming Mode. Selecting it opens the game page without launching. Direct play is planned for a later build.

## Build

Use pnpm 9.15.9.

```sh
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm run build
```

Rollup writes the plugin frontend to `dist/index.js`.

## Lint and package

Run `pnpm run lint` to check the TypeScript and Rollup config. GitHub Actions runs lint on pull requests and branch pushes.

With `zip` installed, run `pnpm run package` on simensis to build the installable `dist/decky-straight-to-play.zip` for direct transfer to a test device. Pushing a version tag such as `v0.1.0` builds the same ZIP as a GitHub Actions artifact.
