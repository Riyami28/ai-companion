import { create } from "zustand";
import { FacialExpression } from "@/lib/emotionMap";

interface AvatarState {
  currentEmotion: string;
  targetExpression: FacialExpression;
  isTalking: boolean;
  mouthOpenness: number;
  setEmotion: (emotion: string) => void;
  setTargetExpression: (expression: FacialExpression) => void;
  setTalking: (talking: boolean) => void;
  setMouthOpenness: (openness: number) => void;
}

export const useAvatarStore = create<AvatarState>((set) => ({
  currentEmotion: "neutral",
  targetExpression: {
    mouthSmile: 0,
    mouthOpen: 0,
    eyeSquint: 0,
    eyeWide: 0,
    browUp: 0,
    browDown: 0,
    browFurrow: 0,
  },
  isTalking: false,
  mouthOpenness: 0,

  setEmotion: (emotion) => set({ currentEmotion: emotion }),
  setTargetExpression: (expression) => set({ targetExpression: expression }),
  setTalking: (talking) => set({ isTalking: talking }),
  setMouthOpenness: (openness) => set({ mouthOpenness: openness }),
}));
