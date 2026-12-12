import React from "react";
import { Composition } from "remotion";
import { MobileSimulatorStage } from "./components/MobileSimulatorStage";
import { TerminalCliStage } from "./components/TerminalCliStage";
import { EP00CreativeDemo } from "./compositions/EP00CreativeDemo";
import { EP00Full } from "./compositions/EP00Full";
import { EP00Sample } from "./compositions/EP00Sample";
import { EP00TightSlice } from "./compositions/EP00TightSlice";
import ep00FullV2Timeline from "./data/ep00-full-v2-timeline.json";
import ep00TightTimeline from "./data/ep00-tight-timeline.json";
import ep00Timeline from "./data/ep00-timeline.json";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EP00TightSlice"
        component={EP00TightSlice}
        durationInFrames={ep00TightTimeline.totalFrames}
        fps={ep00TightTimeline.fps}
        width={1920}
        height={1080}
      />
      <Composition
        id="EP00Full"
        component={EP00Full}
        durationInFrames={ep00FullV2Timeline.totalFrames}
        fps={ep00FullV2Timeline.fps}
        width={1920}
        height={1080}
      />
      <Composition
        id="EP00CreativeDemo"
        component={EP00CreativeDemo}
        durationInFrames={1350}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="EP00Sample"
        component={EP00Sample}
        durationInFrames={1350}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TerminalStagePreview"
        component={TerminalCliStage}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MobileSimulatorPreview"
        component={MobileSimulatorStage}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
