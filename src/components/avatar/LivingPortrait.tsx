"use client";

import { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useChatStore } from "@/stores/chatStore";
import { useAvatarStore } from "@/stores/avatarStore";

// The animated photo plane inside Three.js
function AnimatedPhoto({ textureUrl }: { textureUrl: string }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { isSpeaking } = useChatStore();
  const { isTalking, mouthOpenness } = useAvatarStore();
  const { viewport } = useThree();

  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(textureUrl);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, [textureUrl]);

  // Create geometry with enough subdivisions for deformation
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(3, 3, 60, 60);
    // Store original positions
    const positions = geo.attributes.position.array as Float32Array;
    const originals = new Float32Array(positions.length);
    originals.set(positions);
    geo.setAttribute("original", new THREE.BufferAttribute(originals, 3));
    return geo;
  }, []);

  const material = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      map: texture,
      transparent: false,
    });
  }, [texture]);

  // Track smooth values
  const smoothMouth = useRef(0);
  const smoothBreath = useRef(0);
  const blinkTimer = useRef(Math.random() * 5);
  const blinkState = useRef(0);
  const headTiltX = useRef(0);
  const headTiltY = useRef(0);
  const targetTiltX = useRef(0);
  const targetTiltY = useRef(0);
  const idleTime = useRef(0);
  const tiltChangeTimer = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    const geo = meshRef.current.geometry;
    const positions = geo.attributes.position.array as Float32Array;
    const originals = (geo.attributes.original as THREE.BufferAttribute).array as Float32Array;
    const time = performance.now() * 0.001;
    idleTime.current += delta;

    // --- Smooth mouth ---
    const targetMouth = isTalking || isSpeaking ? mouthOpenness : 0;
    smoothMouth.current += (targetMouth - smoothMouth.current) * Math.min(delta * 12, 1);

    // --- Breathing ---
    smoothBreath.current = Math.sin(time * 1.2) * 0.008;

    // --- Blinking ---
    blinkTimer.current += delta;
    if (blinkTimer.current > 3.5 + Math.random() * 3) {
      blinkTimer.current = 0;
      blinkState.current = 1.0;
    }
    if (blinkState.current > 0) {
      blinkState.current = Math.max(0, blinkState.current - delta * 7);
    }
    const blink = Math.sin(blinkState.current * Math.PI);

    // --- Head movement (slow, natural) ---
    tiltChangeTimer.current += delta;
    if (tiltChangeTimer.current > 2 + Math.random() * 3) {
      tiltChangeTimer.current = 0;
      targetTiltX.current = (Math.random() - 0.5) * 0.04;
      targetTiltY.current = (Math.random() - 0.5) * 0.03;
    }
    headTiltX.current += (targetTiltX.current - headTiltX.current) * delta * 0.8;
    headTiltY.current += (targetTiltY.current - headTiltY.current) * delta * 0.8;

    // When speaking, add more dynamic head movement
    const speakingBoost = isSpeaking || isTalking ? 1.5 : 1.0;

    meshRef.current.rotation.x = headTiltX.current * speakingBoost;
    meshRef.current.rotation.y = headTiltY.current * speakingBoost;
    meshRef.current.rotation.z = Math.sin(time * 0.3) * 0.005 * speakingBoost;

    // --- Vertex deformation ---
    for (let i = 0; i < positions.length; i += 3) {
      const ox = originals[i];
      const oy = originals[i + 1];
      const oz = originals[i + 2];

      // UV coordinates (plane goes from -1.5 to 1.5, map to 0-1)
      const u = (ox + 1.5) / 3.0; // 0 = left, 1 = right
      const v = (oy + 1.5) / 3.0; // 0 = bottom, 1 = top

      let dx = 0;
      let dy = 0;
      let dz = 0;

      // --- Breathing (whole body subtle expansion) ---
      dx += ox * smoothBreath.current;
      dy += oy * smoothBreath.current * 0.5;

      // --- Shoulder/body breathing ---
      if (v < 0.25) {
        dy += Math.sin(time * 1.2) * 0.01;
      }

      // --- Mouth region (v: ~0.32-0.42, u: ~0.35-0.65) ---
      const mouthCenterU = 0.5;
      const mouthCenterV = 0.37;
      const mouthRadiusU = 0.15;
      const mouthRadiusV = 0.06;

      const mouthDistU = (u - mouthCenterU) / mouthRadiusU;
      const mouthDistV = (v - mouthCenterV) / mouthRadiusV;
      const mouthDist = mouthDistU * mouthDistU + mouthDistV * mouthDistV;

      if (mouthDist < 1.0) {
        const mouthWeight = 1.0 - mouthDist;
        const mouthAmount = smoothMouth.current * 0.08;

        // Lower jaw drops down
        if (v < mouthCenterV) {
          dy -= mouthWeight * mouthAmount * 1.5;
          // Slight forward push for realism
          dz += mouthWeight * mouthAmount * 0.3;
        }
        // Upper lip slight raise
        if (v > mouthCenterV) {
          dy += mouthWeight * mouthAmount * 0.3;
        }
        // Mouth corners pull slightly when talking
        if (Math.abs(mouthDistU) > 0.5) {
          dx += Math.sign(mouthDistU) * mouthWeight * mouthAmount * 0.15;
        }
      }

      // --- Chin follows jaw ---
      const chinV = 0.28;
      const chinDist = Math.max(0, 1.0 - Math.abs(v - chinV) / 0.08);
      const chinU = Math.max(0, 1.0 - Math.abs(u - 0.5) / 0.2);
      dy -= chinDist * chinU * smoothMouth.current * 0.04;

      // --- Eye blink (v: ~0.55-0.62) ---
      const leftEyeU = 0.38;
      const rightEyeU = 0.62;
      const eyeV = 0.58;
      const eyeRadiusU = 0.06;
      const eyeRadiusV = 0.03;

      // Left eye
      const leDu = (u - leftEyeU) / eyeRadiusU;
      const leDv = (v - eyeV) / eyeRadiusV;
      const leDist = leDu * leDu + leDv * leDv;
      if (leDist < 1.0 && blink > 0.1) {
        const eyeWeight = (1.0 - leDist) * blink;
        if (v > eyeV) dy -= eyeWeight * 0.015;
        if (v < eyeV) dy += eyeWeight * 0.015;
      }

      // Right eye
      const reDu = (u - rightEyeU) / eyeRadiusU;
      const reDv = (v - eyeV) / eyeRadiusV;
      const reDist = reDu * reDu + reDv * reDv;
      if (reDist < 1.0 && blink > 0.1) {
        const eyeWeight = (1.0 - reDist) * blink;
        if (v > eyeV) dy -= eyeWeight * 0.015;
        if (v < eyeV) dy += eyeWeight * 0.015;
      }

      // --- Eyebrow micro-movement ---
      const browV = 0.65;
      if (Math.abs(v - browV) < 0.03) {
        dy += Math.sin(time * 0.8 + u * 3.0) * 0.002;
        if (isSpeaking || isTalking) {
          dy += Math.sin(time * 2.5) * 0.003;
        }
      }

      // --- Subtle face micro-movements (makes it feel alive) ---
      dx += Math.sin(time * 0.7 + v * 2.0) * 0.001;
      dy += Math.sin(time * 0.5 + u * 2.0) * 0.001;

      // --- Speaking emphasis (slight forward push of face) ---
      if (isSpeaking || isTalking) {
        const faceCenterDist = Math.sqrt((u - 0.5) ** 2 + (v - 0.5) ** 2);
        if (faceCenterDist < 0.3) {
          dz += (0.3 - faceCenterDist) * smoothMouth.current * 0.02;
        }
      }

      positions[i] = ox + dx;
      positions[i + 1] = oy + dy;
      positions[i + 2] = oz + dz;
    }

    geo.attributes.position.needsUpdate = true;
  });

  // Scale to fill viewport nicely
  const scale = Math.min(viewport.width / 3, viewport.height / 3) * 1.1;

  return (
    <mesh ref={meshRef} geometry={geometry} material={material} scale={scale}>
    </mesh>
  );
}

// Upload overlay component
function UploadOverlay({ onUpload }: { onUpload: () => void }) {
  return (
    <div
      onClick={onUpload}
      className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer z-10 bg-gradient-to-br from-violet-950/80 to-indigo-950/80 backdrop-blur-sm"
    >
      <div className="w-32 h-32 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center mb-4 hover:border-violet-400/50 transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 text-white/30">
          <path fillRule="evenodd" d="M11.47 2.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 01-1.06 1.06l-3.22-3.22V16.5a.75.75 0 01-1.5 0V4.81L8.03 8.03a.75.75 0 01-1.06-1.06l4.5-4.5zM3 15.75a.75.75 0 01.75.75v2.25a1.5 1.5 0 001.5 1.5h13.5a1.5 1.5 0 001.5-1.5V16.5a.75.75 0 011.5 0v2.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V16.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
        </svg>
      </div>
      <span className="text-white/50 text-lg font-medium">Upload Your Photo</span>
      <span className="text-white/25 text-sm mt-1">Your face will come alive</span>
    </div>
  );
}

// Main component - just the avatar canvas, no UI chrome
export function LivingPortrait() {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("rajat-avatar-photo");
    if (saved) setPhotoUrl(saved);
  }, []);

  const handleUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPhotoUrl(dataUrl);
      localStorage.setItem("rajat-avatar-photo", dataUrl);
    };
    reader.readAsDataURL(file);
  }, []);

  const triggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <div className="absolute inset-0">
        {photoUrl ? (
          <Canvas
            camera={{ position: [0, 0, 2.8], fov: 40 }}
            gl={{ antialias: true, alpha: false }}
            dpr={[1, 2]}
            style={{ background: "#000" }}
          >
            <AnimatedPhoto textureUrl={photoUrl} />
          </Canvas>
        ) : null}
      </div>

      {!photoUrl && (
        <UploadOverlay onUpload={triggerUpload} />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUpload}
      />
    </div>
  );

  // Expose trigger for parent
}

// Re-export for parent to trigger upload
export { LivingPortrait as default };
