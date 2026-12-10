import { definePlugin } from "@decky/api";

export default definePlugin(() => ({
  name: "Straight to Play",
  title: <span>Straight to Play</span>,
  content: <p>Library controls are unchanged in this build.</p>,
  icon: <span aria-hidden="true">▶</span>,
}));
