"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useChatStore } from "@/stores/chatStore";
import { useEmotionStore } from "@/stores/emotionStore";
import { useAvatarStore } from "@/stores/avatarStore";

export function PhotoAvatar() {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isSpeaking, isListening } = useChatStore();
  const { detectedEmotion, isCameraActive } = useEmotionStore();
  const { isTalking, mouthOpenness } = useAvatarStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  // Load saved photo from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("astra-avatar-photo");
    if (saved) setPhotoUrl(saved);
  }, []);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPhotoUrl(dataUrl);
      localStorage.setItem("astra-avatar-photo", dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // Animated ring effect
  const drawRing = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 400;
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 155;

    ctx.clearRect(0, 0, size, size);

    const time = Date.now() * 0.002;

    // Outer glow
    const glowIntensity = isSpeaking || isTalking ? 0.4 + Math.sin(time * 3) * 0.2 : 0.15;

    // Mood-based colors
    let color1 = "#8b5cf6"; // violet
    let color2 = "#6366f1"; // indigo
    let color3 = "#a78bfa"; // light violet

    if (isCameraActive) {
      switch (detectedEmotion) {
        case "happy":
          color1 = "#f59e0b"; color2 = "#ef4444"; color3 = "#fbbf24";
          break;
        case "sad":
          color1 = "#3b82f6"; color2 = "#6366f1"; color3 = "#93c5fd";
          break;
        case "angry":
          color1 = "#ef4444"; color2 = "#dc2626"; color3 = "#f87171";
          break;
        case "surprised":
          color1 = "#10b981"; color2 = "#06b6d4"; color3 = "#34d399";
          break;
      }
    }

    if (isSpeaking || isTalking) {
      color1 = "#a78bfa"; color2 = "#c084fc"; color3 = "#e9d5ff";
    }

    // Draw animated gradient ring
    const segments = 120;
    const lineWidth = isSpeaking || isTalking ? 4 + Math.sin(time * 4) * 2 : 3;

    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2 + time;
      const nextAngle = ((i + 1) / segments) * Math.PI * 2 + time;

      const progress = i / segments;
      const alpha = 0.3 + Math.sin(progress * Math.PI * 2 + time * 2) * 0.3 + glowIntensity;

      ctx.beginPath();
      ctx.arc(cx, cy, radius, angle, nextAngle + 0.02);
      ctx.strokeStyle = progress < 0.33 ? color1 : progress < 0.66 ? color2 : color3;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.lineWidth = lineWidth + Math.sin(progress * Math.PI * 6 + time * 3) * 1.5;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Speaking pulse rings
    if (isSpeaking || isTalking) {
      const pulseCount = 3;
      for (let p = 0; p < pulseCount; p++) {
        const pulsePhase = (time * 1.5 + p * 0.8) % 3;
        const pulseRadius = radius + pulsePhase * 25;
        const pulseAlpha = Math.max(0, 0.3 - pulsePhase * 0.1);

        ctx.beginPath();
        ctx.arc(cx, cy, pulseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = color1;
        ctx.globalAlpha = pulseAlpha;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Sound wave bars
      const bars = 12;
      const barMaxHeight = 15 + mouthOpenness * 20;
      for (let b = 0; b < bars; b++) {
        const barAngle = (b / bars) * Math.PI * 2 + time * 0.5;
        const barHeight = barMaxHeight * (0.3 + Math.sin(time * 5 + b * 0.9) * 0.7);
        const bx = cx + Math.cos(barAngle) * (radius + 12);
        const by = cy + Math.sin(barAngle) * (radius + 12);
        const ex = cx + Math.cos(barAngle) * (radius + 12 + barHeight);
        const ey = cy + Math.sin(barAngle) * (radius + 12 + barHeight);

        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = color3;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }

    // Listening indicator
    if (isListening) {
      const listenPulse = Math.sin(time * 4) * 0.3 + 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 20, 0, Math.PI * 2);
      ctx.strokeStyle = "#ef4444";
      ctx.globalAlpha = listenPulse;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.globalAlpha = 1;

    animFrameRef.current = requestAnimationFrame(drawRing);
  }, [isSpeaking, isTalking, isListening, mouthOpenness, detectedEmotion, isCameraActive]);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(drawRing);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [drawRing]);

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      {/* Background ambient glow */}
      <div
        className={`absolute w-[350px] h-[350px] rounded-full blur-[80px] transition-colors duration-1000 ${
          isSpeaking
            ? "bg-violet-600/20"
            : isListening
            ? "bg-red-500/15"
            : "bg-violet-900/10"
        }`}
      />

      {/* Animated ring canvas */}
      <canvas
        ref={canvasRef}
        className="absolute w-[400px] h-[400px]"
        style={{ imageRendering: "auto" }}
      />

      {/* Photo circle */}
      <div
        className={`relative w-[280px] h-[280px] rounded-full overflow-hidden border-2 transition-all duration-300 ${
          isSpeaking
            ? "border-violet-400/50 scale-[1.02]"
            : isListening
            ? "border-red-400/50"
            : "border-white/10"
        }`}
        style={{
          boxShadow: isSpeaking
            ? "0 0 60px rgba(139, 92, 246, 0.3), inset 0 0 30px rgba(139, 92, 246, 0.1)"
            : "0 0 30px rgba(139, 92, 246, 0.1)",
        }}
      >
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Avatar"
            className="w-full h-full object-cover"
            onClick={() => fileInputRef.current?.click()}
            style={{ cursor: "pointer" }}
          />
        ) : (
          <div
            className="w-full h-full bg-gradient-to-br from-violet-900/50 to-indigo-900/50 flex flex-col items-center justify-center cursor-pointer hover:from-violet-800/50 hover:to-indigo-800/50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-12 h-12 text-white/30 mb-3"
            >
              <path
                fillRule="evenodd"
                d="M11.47 2.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 01-1.06 1.06l-3.22-3.22V16.5a.75.75 0 01-1.5 0V4.81L8.03 8.03a.75.75 0 01-1.06-1.06l4.5-4.5zM3 15.75a.75.75 0 01.75.75v2.25a1.5 1.5 0 001.5 1.5h13.5a1.5 1.5 0 001.5-1.5V16.5a.75.75 0 011.5 0v2.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V16.5a.75.75 0 01.75-.75z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-white/40 text-sm font-medium">Upload Your Face</span>
            <span className="text-white/20 text-xs mt-1">Click to upload photo</span>
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUpload}
      />

      {/* Status label below avatar */}
      <div className="absolute bottom-8 text-center">
        {isSpeaking && (
          <div className="flex items-center gap-2 text-violet-400 text-xs">
            <span className="flex gap-0.5">
              {[...Array(4)].map((_, i) => (
                <span
                  key={i}
                  className="w-0.5 bg-violet-400 rounded-full animate-pulse"
                  style={{
                    height: `${8 + Math.random() * 8}px`,
                    animationDelay: `${i * 100}ms`,
                    animationDuration: "0.5s",
                  }}
                />
              ))}
            </span>
            Astra is speaking...
          </div>
        )}
        {isListening && !isSpeaking && (
          <div className="flex items-center gap-2 text-red-400 text-xs">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            Listening to you...
          </div>
        )}
      </div>
    </div>
  );
}
