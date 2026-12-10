import { definePlugin } from "@decky/api";
import { PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { useState } from "react";
import { installDirectPlay, type PlaySurface } from "./direct-play";
import { installGameDetailsMenu } from "./game-details";

const preferenceKey = "decky-straight-to-play.enabled";

function surfacePreferenceKey(surface: PlaySurface) {
  return `${preferenceKey}.${surface}`;
}

function isDirectPlayEnabled(surface: PlaySurface) {
  const saved = localStorage.getItem(surfacePreferenceKey(surface)) ?? localStorage.getItem(preferenceKey);
  return saved !== "false";
}

function DirectPlaySetting({ surface, label, description }: {
  surface: PlaySurface;
  label: string;
  description: string;
}) {
  const [enabled, setEnabled] = useState(() => isDirectPlayEnabled(surface));
  return (
    <PanelSectionRow>
      <ToggleField
        label={label}
        description={description}
        checked={enabled}
        onChange={(checked) => {
          localStorage.setItem(surfacePreferenceKey(surface), String(checked));
          setEnabled(checked);
        }}
      />
    </PanelSectionRow>
  );
}

export default definePlugin(() => {
  let removeDetails: (() => void) | undefined;
  let removeDirectPlay: (() => void) | undefined;
  try {
    removeDetails = installGameDetailsMenu();
    if (removeDetails) removeDirectPlay = installDirectPlay(isDirectPlayEnabled);
  } catch (error) {
    console.warn("[Straight to Play] Could not patch Steam's game tiles.", error);
  }

  return {
    name: "Straight to Play",
    title: <span>Straight to Play</span>,
    content: (
      <PanelSection>
        {removeDirectPlay ? (
          <>
            <DirectPlaySetting surface="home" label="Play directly from Home" description="Applies to the Recent Games row." />
            <DirectPlaySetting surface="library" label="Play directly from Library" description="Applies to Library tabs and collections." />
          </>
        ) : (
          <PanelSectionRow>
            <p>{removeDetails ? "Direct play is unavailable on this Steam client." : "Game tile menu unavailable on this Steam client."}</p>
          </PanelSectionRow>
        )}
      </PanelSection>
    ),
    icon: <span aria-hidden="true">▶</span>,
    onDismount: () => {
      try {
        removeDirectPlay?.();
      } finally {
        removeDetails?.();
      }
    },
  };
});
