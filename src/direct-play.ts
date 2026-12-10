import { afterPatch, findModule } from "@decky/ui";
import { cloneElement, isValidElement, type ReactNode } from "react";
import { findLibraryMenuModule, libraryTileClient, libraryTileLaunchSource } from "./steam-library";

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
  currentTarget?: HTMLElement;
  detail?: number;
  preventDefault(): void;
  stopPropagation(): void;
}

type Activate = (event: ActivationEvent) => void;

interface TileElementProps {
  children?: ReactNode;
  onOKButton?: Activate;
  onClick?: Activate;
  navKey?: string;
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
  const resolve = menu?.AH as ResolveAction | undefined;
  const dispatch = menu?.jy as DispatchAction | undefined;
  const portraits = findModule(
    (module) => typeof module?.TK?.type === "function" && module?.aT === libraryPortraitContext &&
      module?.oG === recentPortraitContext && module?.dC === 6 && module?.UT === 7,
  )?.TK as { type: (props: PortraitProps) => ReactNode } | undefined;

  if (typeof resolve !== "function" || typeof dispatch !== "function" || !portraits ||
      !Object.getOwnPropertyDescriptor(portraits, "type")?.writable) return;

  let installed = true;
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

    return patchActivation(result, original, activate);
  });

  return () => {
    installed = false;
    patch.unpatch();
  };
}

function resolvePlay(app: AppOverview, event: ActivationEvent, resolve: ResolveAction, dispatch: DispatchAction) {
  const { SteamUIStore } = window as Window & { SteamUIStore?: { WindowStore?: SteamWindowStore } };
  const instance = SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
  const ownerWindow = instance?.BrowserWindow;
  if (!instance || !ownerWindow || (event.currentTarget?.ownerDocument?.defaultView ?? ownerWindow) !== ownerWindow) {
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
