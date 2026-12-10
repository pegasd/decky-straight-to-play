import { findModuleByExport } from "@decky/ui";

export const libraryTileClient = "mostavailable";
// Steam Stable 1794536281 uses this source for Library portrait tiles.
export const libraryTileLaunchSource = 1000;

export function findLibraryMenuModule(): Record<string, unknown> | undefined {
  return findModuleByExport(
    (value) => typeof value === "function" && value.toString().includes("().LibraryContextMenu"),
  );
}
