import { findModuleByExport } from "@decky/ui";

export const libraryTileClient = "mostavailable";
// Steam uses this launch source for the portrait Options menu.
export const libraryTileLaunchSource = 1000;

export function findModernLibraryScope(): Record<string, unknown> | undefined {
  const { DFL: decky } = window as Window & { DFL?: { moduleScopes?: Map<string, Record<string, unknown>> } };
  // Decky 4 exposes Steam build 1797451042's private menu and portrait code through ES module scopes.
  for (const scope of decky?.moduleScopes?.values() ?? []) {
    if (typeof scope.wU === "function" && scope.wU.toString().includes("{navigator:") &&
        typeof scope.vU === "function" && scope.vU.toString().includes("GetPerClientData") &&
        typeof scope.SU === "function" && scope.SU.toString().includes("Local-only app action") &&
        scope.mee === libraryTileLaunchSource) {
      return scope;
    }
  }
  return undefined;
}

export function findLibraryMenuModule(): Record<string, unknown> | undefined {
  return findModuleByExport(
    (value) => typeof value === "function" && value.toString().includes("().LibraryContextMenu"),
  );
}
