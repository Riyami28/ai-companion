"use client";

import { useEffect, useRef, useState } from "react";
import { useEmotionStore } from "@/stores/emotionStore";
import { useAvatarStore } from "@/stores/avatarStore";
import { EMOTION_EXPRESSIONS } from "@/lib/emotionMap";

export function FaceDetector() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isActive, setIsActive] = useState(false);
  const [statusText, setStatusText] = useState("Camera Off");
  const { setDetectedEmotion, setCameraActive } = useEmotionStore();
  const { setTargetExpression } = useAvatarStore();
  const detectionRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: "user" },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsActive(true);
      setCameraActive(true);
      setStatusText("Detecting emotions...");

      // Simple emotion simulation based on face detection
      // In production, use @vladmandic/human or face-api.js
      startEmotionDetection();
    } catch (error) {
      console.error("Camera error:", error);
      setStatusText("Camera access denied");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (detectionRef.current) {
      clearInterval(detectionRef.current);
    }
    setIsActive(false);
    setCameraActive(false);
    setStatusText("Camera Off");
    setDetectedEmotion("neutral", 0);
    setTargetExpression(EMOTION_EXPRESSIONS.neutral);
  };

  const startEmotionDetection = () => {
    // Simplified emotion detection using canvas pixel analysis
    // This provides a basic approximation - for production use @vladmandic/human
    detectionRef.current = setInterval(() => {
      if (!videoRef.current || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = 320;
      canvas.height = 240;
      ctx.drawImage(videoRef.current, 0, 0, 320, 240);

      // Get image data for simple brightness/movement analysis
      const imageData = ctx.getImageData(0, 0, 320, 240);
      const data = imageData.data;

      // Calculate average brightness (rough proxy for facial activity)
      let totalBrightness = 0;
      for (let i = 0; i < data.length; i += 16) {
        totalBrightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
      }
      const avgBrightness = totalBrightness / (data.length / 16);

      // Simple heuristic: map brightness to emotion state
      // This is a placeholder - real implementation would use ML models
      let emotion = "neutral";
      let confidence = 0.5;

      if (avgBrightness > 140) {
        emotion = "happy";
        confidence = 0.6;
      } else if (avgBrightness < 80) {
        emotion = "sad";
        confidence = 0.5;
      }

      setDetectedEmotion(emotion, confidence);

      const expression = EMOTION_EXPRESSIONS[emotion] || EMOTION_EXPRESSIONS.neutral;
      setTargetExpression(expression);
    }, 500);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black/30 border border-white/10">
        <video
          ref={videoRef}
          className={`w-full h-full object-cover ${isActive ? "opacity-100" : "opacity-0"}`}
          muted
          playsInline
        />
        <canvas ref={canvasRef} className="hidden" />
        {!isActive && (
          <div className="absolute inset-0 flex items-center justify-center text-white/30 text-xs">
            Camera preview
          </div>
        )}
        <div className="absolute top-2 left-2 text-[10px] text-white/50 bg-black/40 px-2 py-0.5 rounded-full">
          {statusText}
        </div>
      </div>
      <button
        onClick={isActive ? stopCamera : startCamera}
        className={`w-full text-xs py-2 rounded-lg transition-colors ${
          isActive
            ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
            : "bg-white/5 text-white/60 hover:bg-white/10"
        }`}
      >
        {isActive ? "Stop Camera" : "Enable Emotion Detection"}
      </button>
    </div>
  );
}
