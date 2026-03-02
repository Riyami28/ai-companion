import { create } from "zustand";

interface EmotionState {
  detectedEmotion: string;
  confidence: number;
  isCameraActive: boolean;
  setDetectedEmotion: (emotion: string, confidence: number) => void;
  setCameraActive: (active: boolean) => void;
}

export const useEmotionStore = create<EmotionState>((set) => ({
  detectedEmotion: "neutral",
  confidence: 0,
  isCameraActive: false,

  setDetectedEmotion: (emotion, confidence) =>
    set({ detectedEmotion: emotion, confidence }),
  setCameraActive: (active) => set({ isCameraActive: active }),
}));
