import React from "react";
import { Sequence } from "remotion";
import { IdeZoomStage } from "./IdeZoomStage";
import { UiSpotlightMask } from "./UiSpotlightMask";

/**
 * Backwards-compatible composite wrapper for EP00Sample
 * In actual episodes (EP 00 – EP 05), mount <UiSpotlightMask /> or <IdeZoomStage /> independently per scenario.
 */
export const UiSpotlightAndZoom: React.FC = () => (
  <>
    <Sequence from={0} durationInFrames={150}>
      <UiSpotlightMask />
    </Sequence>
    <Sequence from={150} durationInFrames={180}>
      <IdeZoomStage />
    </Sequence>
  </>
);
