export const POUR_ANIMATION_CONFIG = {
  moveDurationMs: 240,
  pourBaseDurationMs: 440,
  pourPerLayerDurationMs: 130,

  tiltRightDeg: 64,
  tiltLeftDeg: -64,

  // Coordinates are relative to the 96 x 196 bottle button.
  bottlePivotX: 48,
  bottlePivotY: 153,
  mouthLocalRightX: 73,
  mouthLocalRightY: 17,
  mouthLocalLeftX: 23,
  mouthLocalLeftY: 17,

  targetCenterX: 48,
  streamStartOffsetY: -16,
  liquidBottomY: 145,
  liquidLayerHeight: 25,
} as const
