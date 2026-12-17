# Straight to Play

A Decky plugin for direct playback from Steam’s Home recents and Library, with an Open Game Details option in the context menu.

In Steam Gaming Mode, press **A**, **Cross**, or **Enter** on a tile in **Home → Recent Games** or the **Library** to use Steam’s native playback action. Steam handles launching games and apps, playing soundtracks, streaming, and resuming a running game. Tiles that offer an action such as Install or Update still open their details page.

Use **Options → Open Game Details** to browse the page without starting playback, or toggle direct play separately for Home and Library in the Straight to Play panel in Decky.

## Install

Download `decky-straight-to-play.zip` from the [latest GitHub release](https://github.com/pegasd/decky-straight-to-play/releases/latest). In Gaming Mode, enable Developer Mode in Decky’s settings, then choose **Developer → Install Plugin from ZIP File** and select the ZIP.

Verified on familiaris with Steam Stable build `1797451042` and Decky Loader `4.0.0`.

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
