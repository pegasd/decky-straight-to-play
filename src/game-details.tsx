import { fakeRenderComponent, findModuleByExport, MenuItem } from "@decky/ui";
import type { ReactNode } from "react";

// Steam Stable 1794536281 uses this source for Library portrait tiles.
const libraryTileLaunchSource = 1000;

interface LibraryMenuProps {
  launchSource?: number;
  bInGamepadUI?: boolean;
  client?: string;
  omitPrimaryAction?: boolean;
  overview?: { appid?: number };
  strCollectionId?: string;
  navigator?: {
    App(appid: number, options: { strCollectionId?: string }): void;
  };
}

interface LibraryMenu {
  props: LibraryMenuProps;
}

export function installGameDetailsMenu(): (() => void) | undefined {
  const menuModule = findModuleByExport(
    (value) => typeof value === "function" && value.toString().includes("().LibraryContextMenu"),
  ) as Record<string, unknown> | undefined;
  const wrapper = Object.values(menuModule ?? {}).find(
    (value): value is Function =>
      typeof value === "function" && value.toString().includes("{navigator:"),
  );

  if (!wrapper || !MenuItem) return;

  const menu = fakeRenderComponent(wrapper) as { type?: { prototype?: LibraryMenu } } | undefined;
  const prototype = menu?.type?.prototype;
  const method = "GetPrimaryActionMenuItem";
  if (!prototype) return;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, method);
  if (!descriptor?.configurable || typeof descriptor.get !== "function") return;

  const originalGetter = descriptor.get;
  const get = function (this: LibraryMenu) {
    // Steam memoizes the bound method on the receiver. Keep that cache off the real menu.
    const receiver = Object.create(this);
    const original = originalGetter.call(receiver) as (...args: unknown[]) => ReactNode;
    return (...args: unknown[]) => addGameDetails(this.props, original(...args));
  };
  Object.defineProperty(prototype, method, { ...descriptor, get });

  return () => {
    if (Object.getOwnPropertyDescriptor(prototype, method)?.get === get) {
      Object.defineProperty(prototype, method, descriptor);
    }
  };
}

function addGameDetails(props: LibraryMenuProps, primary: ReactNode): ReactNode {
  const { bInGamepadUI, client, launchSource, omitPrimaryAction, overview, navigator, strCollectionId } = props;
  const appid = overview?.appid;

  // Library tiles supply the collection field even outside a collection.
  if (!bInGamepadUI || client !== "mostavailable" || omitPrimaryAction ||
      launchSource !== libraryTileLaunchSource ||
      !Object.prototype.hasOwnProperty.call(props, "strCollectionId") ||
      typeof appid !== "number" || appid === 0 || typeof navigator?.App !== "function") {
    return primary;
  }

  return (
    <>
      {primary}
      <MenuItem onSelected={() => navigator.App(appid, { strCollectionId })}>
        Open Game Details
      </MenuItem>
    </>
  );
}
