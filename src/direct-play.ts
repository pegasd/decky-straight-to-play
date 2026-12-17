import { afterPatch, findModule, getReactInstance } from "@decky/ui";
import { cloneElement, isValidElement, type ReactNode } from "react";
import { findLibraryMenuModule, findModernLibraryScope, libraryTileClient, libraryTileLaunchSource } from "./steam-library";

interface AppOverview {
  appid: number;
}

interface SteamWindow {
  BrowserWindow?: Window;
}

interface SteamWindowStore {
  GamepadUIMainWindowInstance?: SteamWindow;
}

interface PortraitProps {
  app?: AppOverview;
  context?: number;
  onClick?: unknown;
}

interface ActivationEvent {
  currentTarget?: EventTarget | null;
  detail?: number;
  preventDefault(): void;
  stopPropagation(): void;
}

type Activate = (event: ActivationEvent) => void;

interface PortraitFiber {
  elementType?: unknown;
  memoizedProps?: PortraitProps & TileElementProps;
  return?: PortraitFiber;
}

interface TileElementProps {
  children?: ReactNode;
  onOKButton?: Activate;
  onClick?: Activate;
  navKey?: string;
  bDisabled?: boolean;
}

type ResolveAction = (instance: SteamWindow, app: AppOverview, client: string) => string | null;
type DispatchAction = (action: string, app: AppOverview, client: string, source: number, ownerWindow: Window) =>
  (() => void) | null;

// Steam portrait contexts for Library collections and the Home recents carousel.
const libraryPortraitContext = 1;
const recentPortraitContext = 2;

const playbackActions = new Set(["Play", "Launch", "PlayMusic", "Stream", "Connect", "ResumeGameInProgress"]);

export type PlaySurface = "home" | "library";

export function installDirectPlay(isEnabled: (surface: PlaySurface) => boolean): (() => void) | undefined {
  const menu = findLibraryMenuModule();
  const scope = findModernLibraryScope();
  const resolve = (scope?.vU ?? menu?.AH) as ResolveAction | undefined;
  const dispatch = (scope?.SU ?? menu?.jy) as DispatchAction | undefined;
  const portraits = (scope?.l7 ?? findModule(
    (module) => typeof module?.TK?.type === "function" && module?.aT === libraryPortraitContext &&
      module?.oG === recentPortraitContext && module?.dC === 6 && module?.UT === 7,
  )?.TK) as { type: (props: PortraitProps) => ReactNode } | undefined;

  if (typeof resolve !== "function" || typeof dispatch !== "function" || !portraits ||
      typeof portraits.type !== "function" || !Object.getOwnPropertyDescriptor(portraits, "type")?.writable) return;

  let installed = true;
  const patchedHandlers = new WeakSet<Activate>();
  const startupWindow = getMainSteamWindow()?.BrowserWindow;
  const onMountedTileConfirm = (event: Event) => {
    if (event.defaultPrevented || !isEnabled("home")) return;

    const target = event.target as Element | null;
    if (target?.nodeType !== 1) return;
    let fiber = getReactInstance(target) as PortraitFiber | undefined;
    while (fiber && fiber.elementType !== portraits) {
      const props = fiber.memoizedProps;
      if (props?.bDisabled || (props?.onOKButton && patchedHandlers.has(props.onOKButton))) return;
      fiber = fiber.return;
    }

    const props = fiber?.memoizedProps;
    if (props?.context !== recentPortraitContext || props.onClick || !props.app?.appid) return;

    const launch = resolvePlay(props.app, event, resolve, dispatch);
    if (!launch) return;
    event.preventDefault();
    event.stopPropagation();
    launch();
  };
  const patch = afterPatch(portraits, "type", (args, result: ReactNode) => {
    const { app, context, onClick } = args[0] as PortraitProps;
    if ((context !== libraryPortraitContext && context !== recentPortraitContext) || onClick || !app?.appid ||
        !isValidElement<TileElementProps>(result) || result.props.navKey !== `appportrait_${app.appid}` ||
        typeof result.props.onOKButton !== "function") return result;

    const original = result.props.onOKButton;
    const activate: Activate = (event) => {
      if (!installed || !isEnabled(context === recentPortraitContext ? "home" : "library")) return original(event);

      const launch = resolvePlay(app, event, resolve, dispatch);
      if (!launch) return original(event);
      event.preventDefault();
      event.stopPropagation();
      launch();
    };

    patchedHandlers.add(activate);
    return patchActivation(result, original, activate);
  });

  // Steam can mount Home before Decky loads. Capture confirm before the mounted callback runs.
  startupWindow?.addEventListener("vgp_onok", onMountedTileConfirm, true);

  return () => {
    installed = false;
    startupWindow?.removeEventListener("vgp_onok", onMountedTileConfirm, true);
    patch.unpatch();
  };
}

function getMainSteamWindow() {
  const { SteamUIStore } = window as Window & { SteamUIStore?: { WindowStore?: SteamWindowStore } };
  return SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
}

function resolvePlay(app: AppOverview, event: ActivationEvent, resolve: ResolveAction, dispatch: DispatchAction) {
  const instance = getMainSteamWindow();
  const target = event.currentTarget as HTMLElement | null | undefined;
  const ownerWindow = instance?.BrowserWindow;
  if (!instance || !ownerWindow || (target?.ownerDocument?.defaultView ?? ownerWindow) !== ownerWindow) {
    return;
  }

  try {
    const action = resolve(instance, app, libraryTileClient);
    if (action && playbackActions.has(action)) {
      return dispatch(action, app, libraryTileClient, libraryTileLaunchSource, ownerWindow);
    }
  } catch (error) {
    console.warn("[Straight to Play] Could not resolve Steam's playback action.", error);
  }
  return;
}

function patchActivation(node: ReactNode, original: Activate, activate: Activate): ReactNode {
  if (Array.isArray(node)) {
    const children = node.map((child) => patchActivation(child, original, activate));
    return children.some((child, index) => child !== node[index]) ? children : node;
  }
  if (!isValidElement<TileElementProps>(node)) return node;

  const { onOKButton, onClick, children } = node.props;
  const patchedChildren = patchActivation(children, original, activate);
  if (onOKButton !== original && onClick !== original && patchedChildren === children) return node;

  return cloneElement(node, {
    ...(onOKButton === original && { onOKButton: activate }),
    ...(onClick === original && {
      onClick: (event: ActivationEvent) => (event.detail === 0 ? activate(event) : original(event)),
    }),
    children: patchedChildren,
  });
}
