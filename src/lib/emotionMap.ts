export interface FacialExpression {
  mouthSmile: number;
  mouthOpen: number;
  eyeSquint: number;
  eyeWide: number;
  browUp: number;
  browDown: number;
  browFurrow: number;
}

const DEFAULT_EXPRESSION: FacialExpression = {
  mouthSmile: 0,
  mouthOpen: 0,
  eyeSquint: 0,
  eyeWide: 0,
  browUp: 0,
  browDown: 0,
  browFurrow: 0,
};

export const EMOTION_EXPRESSIONS: Record<string, FacialExpression> = {
  happy: {
    ...DEFAULT_EXPRESSION,
    mouthSmile: 0.8,
    eyeSquint: 0.3,
    browUp: 0.2,
  },
  sad: {
    ...DEFAULT_EXPRESSION,
    mouthSmile: -0.5,
    browUp: 0.5,
    browFurrow: 0.3,
  },
  angry: {
    ...DEFAULT_EXPRESSION,
    mouthSmile: -0.3,
    browDown: 0.7,
    browFurrow: 0.6,
  },
  surprised: {
    ...DEFAULT_EXPRESSION,
    mouthOpen: 0.6,
    eyeWide: 0.8,
    browUp: 0.9,
  },
  fearful: {
    ...DEFAULT_EXPRESSION,
    mouthOpen: 0.3,
    eyeWide: 0.6,
    browUp: 0.7,
    browFurrow: 0.2,
  },
  disgusted: {
    ...DEFAULT_EXPRESSION,
    mouthSmile: -0.4,
    browDown: 0.4,
    browFurrow: 0.5,
    eyeSquint: 0.3,
  },
  neutral: { ...DEFAULT_EXPRESSION },
};

export function lerpExpression(
  current: FacialExpression,
  target: FacialExpression,
  alpha: number
): FacialExpression {
  return {
    mouthSmile: current.mouthSmile + (target.mouthSmile - current.mouthSmile) * alpha,
    mouthOpen: current.mouthOpen + (target.mouthOpen - current.mouthOpen) * alpha,
    eyeSquint: current.eyeSquint + (target.eyeSquint - current.eyeSquint) * alpha,
    eyeWide: current.eyeWide + (target.eyeWide - current.eyeWide) * alpha,
    browUp: current.browUp + (target.browUp - current.browUp) * alpha,
    browDown: current.browDown + (target.browDown - current.browDown) * alpha,
    browFurrow: current.browFurrow + (target.browFurrow - current.browFurrow) * alpha,
  };
}
