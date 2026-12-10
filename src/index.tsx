import { definePlugin } from "@decky/api";
import { installGameDetailsMenu } from "./game-details";

export default definePlugin(() => {
  let uninstall: (() => void) | undefined;
  try {
    uninstall = installGameDetailsMenu();
  } catch (error) {
    console.warn("[Straight to Play] Could not patch the Library Options menu.", error);
  }

  return {
    name: "Straight to Play",
    title: <span>Straight to Play</span>,
    content: <p>{uninstall ? "Open Game Details is available in Library Options." : "Library menu unavailable on this Steam client."}</p>,
    icon: <span aria-hidden="true">▶</span>,
    onDismount: uninstall,
  };
});
