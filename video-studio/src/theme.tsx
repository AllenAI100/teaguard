import React from "react";
import { Easing, staticFile } from "remotion";
import styleConfig from "./editing-style.json";

export const VIDEO_STYLE = styleConfig;

export const COLORS = styleConfig.colors;
export const FONTS = styleConfig.typography;

/** Unified Gucha-style non-linear easing (Expo.out) — zero robotic linear motion */
export const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** Critically damped calm spring — zero flashy bounce/overshoot */
export const CALM_SPRING = { damping: 22, stiffness: 170 };

export const GlobalFonts: React.FC = () => (
  <style>{`
    @font-face {
      font-family: 'LXGW WenKai';
      src: url('${staticFile("assets/LXGWWenKai.ttf")}') format('truetype');
      font-weight: 400 700;
      font-style: normal;
    }
    * {
      box-sizing: border-box;
      -webkit-font-smoothing: antialiased;
    }
  `}</style>
);
