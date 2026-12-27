/** The four numbers of a CSS `cubic-bezier`. They also work in React Native. */
export type MotionCurve = readonly [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
];

/** How a theme moves. Durations are milliseconds and distances are pixels. */
export type ThemeMotion = Readonly<{
  duration: Readonly<{
    /** Answers to a press, such as a button that gives way. */
    instant: number;
    /** Things that leave, and small marks. */
    fast: number;
    /** Things that arrive, open or close. */
    normal: number;
    /** Large panels that cross the screen. */
    slow: number;
  }>;
  easing: Readonly<{
    standard: MotionCurve;
    enter: MotionCurve;
    exit: MotionCurve;
  }>;
  /** For parts that slide between two places. Less damping bounces more. */
  spring: Readonly<{ stiffness: number; damping: number; mass: number }>;
  /** The size something starts from, or shrinks to while pressed. */
  scale: Readonly<{ press: number; popover: number; dialog: number }>;
  distance: Readonly<{
    /** How far content moves as it fades in. */
    slide: number;
    toast: number;
  }>;
}>;

/** Any part of any group. */
export type MotionOverrides = Readonly<{
  [Group in keyof ThemeMotion]?: Partial<ThemeMotion[Group]>;
}>;

export const defaultMotion: ThemeMotion = {
  duration: { instant: 80, fast: 130, normal: 200, slow: 260 },
  easing: {
    standard: [0.2, 0, 0, 1],
    enter: [0.16, 1, 0.3, 1],
    exit: [0.4, 0, 1, 1],
  },
  spring: { stiffness: 420, damping: 38, mass: 1 },
  scale: { press: 0.97, popover: 0.96, dialog: 0.97 },
  distance: { slide: 8, toast: 16 },
};

/** A curve as CSS, for a web-only `transitionTimingFunction`. */
export const toCssEasing = (curve: MotionCurve): string =>
  `cubic-bezier(${curve.join(", ")})`;
