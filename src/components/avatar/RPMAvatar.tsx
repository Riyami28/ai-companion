"use client";

import { useRef, useState, useEffect, useCallback, Component, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useChatStore } from "@/stores/chatStore";
import { useAvatarStore } from "@/stores/avatarStore";

const AVATAR_STORAGE_KEY = "rajat-rpm-avatar-url";

// Use "builtin" as a sentinel for the geometric avatar
const BUILTIN_AVATAR = "builtin";

// User's RPM avatar - optimized with lower LOD and smaller textures
const DEFAULT_AVATAR_URL =
  "https://models.readyplayer.me/69a5404d2de3dcd983d99277.glb?morphTargets=ARKit&textureAtlas=512&lod=1";

// Error boundary to catch GLB load failures
class AvatarErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

// Animated avatar model loaded from GLB
function AvatarModel({ url, onLoaded }: { url: string; onLoaded?: () => void }) {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const { isSpeaking } = useChatStore();
  const { isTalking, mouthOpenness } = useAvatarStore();
  const loadedRef = useRef(false);

  // Signal loaded once scene is available
  useEffect(() => {
    if (scene && !loadedRef.current) {
      loadedRef.current = true;
      onLoaded?.();
    }
  }, [scene, onLoaded]);

  const morphMeshes = useRef<THREE.SkinnedMesh[]>([]);

  useEffect(() => {
    const meshes: THREE.SkinnedMesh[] = [];
    scene.traverse((child) => {
      if ((child as THREE.SkinnedMesh).isSkinnedMesh) {
        const mesh = child as THREE.SkinnedMesh;
        if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
          meshes.push(mesh);
        }
      }
    });
    morphMeshes.current = meshes;
  }, [scene]);

  const sMouth = useRef(0);
  const blinkT = useRef(Math.random() * 3);
  const blinkV = useRef(0);
  const hRX = useRef(0);
  const hRY = useRef(0);
  const hTX = useRef(0);
  const hTY = useRef(0);
  const hTimer = useRef(0);

  const setMorph = useCallback((name: string, value: number) => {
    morphMeshes.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;
      if (dict && influences && name in dict) {
        influences[dict[name]] = value;
      }
    });
  }, []);

  useFrame((_, dt) => {
    if (!groupRef.current) return;
    const t = performance.now() * 0.001;
    const talking = isSpeaking || isTalking;

    // Mouth
    const mTarget = talking ? mouthOpenness : 0;
    sMouth.current += (mTarget - sMouth.current) * Math.min(dt * 14, 1);
    setMorph("jawOpen", sMouth.current * 0.7);
    setMorph("mouthOpen", sMouth.current * 0.5);
    setMorph("mouthSmile", talking ? 0.15 : 0.05);

    // Blink
    blinkT.current += dt;
    if (blinkT.current > 3 + Math.random() * 2) {
      blinkT.current = 0;
      blinkV.current = 1;
    }
    if (blinkV.current > 0) blinkV.current = Math.max(0, blinkV.current - dt * 8);
    const blink = Math.sin(blinkV.current * Math.PI);
    setMorph("eyeBlinkLeft", blink);
    setMorph("eyeBlinkRight", blink);

    // Head movement - gentle bobbing like Allen
    hTimer.current += dt;
    if (hTimer.current > 2 + Math.random() * 2) {
      hTimer.current = 0;
      hTX.current = (Math.random() - 0.5) * 0.035;
      hTY.current = (Math.random() - 0.5) * 0.025;
    }
    hRX.current += (hTX.current - hRX.current) * dt * 1.5;
    hRY.current += (hTY.current - hRY.current) * dt * 1.5;
    const boost = talking ? 1.6 : 1;
    groupRef.current.rotation.x = hRX.current * boost;
    groupRef.current.rotation.y = hRY.current * boost;
    groupRef.current.rotation.z = Math.sin(t * 0.5) * 0.006;

    // Breathing
    groupRef.current.position.y = -2.65 + Math.sin(t * 1.3) * 0.008;

    // Eyebrow + expression when talking
    if (talking) {
      setMorph("browInnerUp", Math.sin(t * 2.5) * 0.15);
      setMorph("cheekSquintLeft", 0.05);
      setMorph("cheekSquintRight", 0.05);
    } else {
      setMorph("browInnerUp", 0);
      setMorph("cheekSquintLeft", 0);
      setMorph("cheekSquintRight", 0);
    }
  });

  return (
    <group ref={groupRef} position={[0, -2.65, 0]} scale={1.8}>
      <primitive object={scene} />
    </group>
  );
}

// Setup screen - RPM iframe + default avatar option
function AvatarSetup({ onAvatarReady }: { onAvatarReady: (url: string) => void }) {
  const [mode, setMode] = useState<"choice" | "create" | "paste">("choice");
  const [url, setUrl] = useState("");

  // Listen for RPM postMessage
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (typeof event.data === "string") {
        try {
          const data = JSON.parse(event.data);
          if (data.source === "readyplayerme" && data.eventName === "v1.avatar.exported") {
            const avatarUrl = data.data.url + "?morphTargets=ARKit&textureAtlas=1024";
            onAvatarReady(avatarUrl);
          }
        } catch {
          if (event.data.includes("readyplayer.me") && event.data.endsWith(".glb")) {
            onAvatarReady(event.data + "?morphTargets=ARKit&textureAtlas=1024");
          }
        }
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onAvatarReady]);

  // Choice screen
  if (mode === "choice") {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a] z-10">
        <div className="w-full max-w-sm mx-auto px-6 text-center">
          {/* Logo */}
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-violet-500/20">
            <span className="text-2xl text-white font-bold">R</span>
          </div>
          <h1 className="text-white text-xl font-semibold mb-1">Rajat</h1>
          <p className="text-white/30 text-sm mb-8">Your AI Companion</p>

          <div className="space-y-3">
            {/* Quick start with user's avatar */}
            <button
              onClick={() => onAvatarReady(DEFAULT_AVATAR_URL)}
              className="w-full bg-violet-600 hover:bg-violet-500 text-white rounded-2xl px-5 py-4 text-sm font-medium transition-all hover:shadow-lg hover:shadow-violet-500/20 flex items-center justify-center gap-3"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
              </svg>
              Start Talking
            </button>

            {/* Create custom 3D avatar from selfie */}
            <button
              onClick={() => setMode("create")}
              className="w-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-2xl px-5 py-4 text-sm transition-all border border-white/[0.06] flex items-center justify-center gap-3"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
              </svg>
              Create Avatar from Selfie
            </button>

            {/* Paste URL */}
            <button
              onClick={() => setMode("paste")}
              className="text-white/20 hover:text-white/40 text-xs transition-colors mt-2"
            >
              Or paste a Ready Player Me URL
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Create avatar via RPM iframe
  if (mode === "create") {
    return (
      <div className="absolute inset-0 flex flex-col bg-[#0a0a1a] z-10">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => setMode("choice")} className="text-white/40 hover:text-white text-sm flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
            </svg>
            Back
          </button>
          <span className="text-white/30 text-xs">Upload your selfie to create an avatar</span>
        </div>
        <div className="flex-1 min-h-0">
          <iframe
            src="https://demo.readyplayer.me/avatar?frameApi&clearCache"
            className="w-full h-full border-0"
            allow="camera *; microphone *; clipboard-write"
            title="Ready Player Me"
          />
        </div>
      </div>
    );
  }

  // Paste URL mode
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a] z-10">
      <div className="w-full max-w-sm mx-auto px-6 text-center">
        <button onClick={() => setMode("choice")} className="text-white/40 hover:text-white text-sm flex items-center gap-1 mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
          </svg>
          Back
        </button>
        <h2 className="text-white/70 text-base font-medium mb-4">Paste Avatar URL</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://models.readyplayer.me/xxxxx.glb"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-violet-500/50"
          />
          <button
            onClick={() => {
              if (url.trim()) {
                const finalUrl = url.includes("morphTargets") ? url : url + "?morphTargets=ARKit&textureAtlas=1024";
                onAvatarReady(finalUrl);
              }
            }}
            disabled={!url.trim()}
            className="bg-violet-600 hover:bg-violet-500 disabled:opacity-30 text-white rounded-xl px-4 py-3 text-sm font-medium transition-colors"
          >
            Load
          </button>
        </div>
      </div>
    </div>
  );
}

// Import the geometric fallback avatar
import Avatar3DInner from "./Avatar3D";

export default function RPMAvatar() {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const { setAvatarReady } = useChatStore();

  useEffect(() => {
    const saved = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (saved) {
      setAvatarUrl(saved);
      // Builtin avatar is instantly ready
      if (saved === BUILTIN_AVATAR) setAvatarReady(true);
    }
    setLoading(false);
  }, [setAvatarReady]);

  const handleAvatarReady = useCallback((url: string) => {
    setAvatarUrl(url);
    setReady(false);
    localStorage.setItem(AVATAR_STORAGE_KEY, url);
    if (url === BUILTIN_AVATAR) setAvatarReady(true);
  }, [setAvatarReady]);

  const handleLoadError = useCallback(() => {
    // If GLB fails to load, fall back to builtin
    localStorage.setItem(AVATAR_STORAGE_KEY, BUILTIN_AVATAR);
    setAvatarUrl(BUILTIN_AVATAR);
  }, []);

  if (loading) {
    return <div className="w-full h-full bg-[#0a0a1a]" />;
  }

  // No avatar chosen yet - show setup
  if (!avatarUrl) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-[#0a0a1a]">
        <AvatarSetup onAvatarReady={handleAvatarReady} />
      </div>
    );
  }

  // Builtin geometric avatar
  if (avatarUrl === BUILTIN_AVATAR) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-[#0a0a1a]">
        <Avatar3DInner />
        <button
          className="absolute bottom-3 right-3 text-white/10 hover:text-white/30 text-[10px] transition-colors z-10"
          onClick={() => {
            localStorage.removeItem(AVATAR_STORAGE_KEY);
            setAvatarUrl(null);
          }}
        >
          Change avatar
        </button>
      </div>
    );
  }

  // RPM GLB avatar
  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a0a1a]">
      <AvatarErrorBoundary onError={handleLoadError}>
        <Canvas
          camera={{ position: [0, 0.55, 2.6], fov: 30 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <color attach="background" args={["#0a0a1a"]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 3, 5]} intensity={1} color="#fff5ee" />
          <directionalLight position={[-3, 1, 3]} intensity={0.3} color="#a78bfa" />
          <pointLight position={[0, -1, 3]} intensity={0.2} color="#818cf8" />
          <AvatarModel url={avatarUrl} onLoaded={() => { setReady(true); setAvatarReady(true); }} />
        </Canvas>
      </AvatarErrorBoundary>
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a1a]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
            <div className="text-white/30 text-sm">Loading avatar...</div>
          </div>
        </div>
      )}
      <button
        className="absolute bottom-3 right-3 text-white/10 hover:text-white/30 text-[10px] transition-colors z-10"
        onClick={() => {
          localStorage.removeItem(AVATAR_STORAGE_KEY);
          setAvatarUrl(null);
        }}
      >
        Change avatar
      </button>
    </div>
  );
}
