"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useChatStore } from "@/stores/chatStore";
import { useAvatarStore } from "@/stores/avatarStore";

const SKIN = "#C68642";
const SKIN_SHADOW = "#A5692E";
const LIP = "#A0604E";
const HAIR = "#0D0D0D";
const EYE_BROWN = "#2C1810";

function Head() {
  const groupRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const lowerLipRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const leftPupilRef = useRef<THREE.Group>(null);
  const rightPupilRef = useRef<THREE.Group>(null);
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);

  const { isSpeaking } = useChatStore();
  const { isTalking, mouthOpenness } = useAvatarStore();

  const sMouth = useRef(0);
  const blinkT = useRef(Math.random() * 3);
  const blinkV = useRef(0);
  const hRX = useRef(0);
  const hRY = useRef(0);
  const hTX = useRef(0);
  const hTY = useRef(0);
  const hTimer = useRef(0);
  const eX = useRef(0);
  const eY = useRef(0);
  const eTX = useRef(0);
  const eTY = useRef(0);
  const eTimer = useRef(0);

  useFrame((_, dt) => {
    if (!groupRef.current) return;
    const t = performance.now() * 0.001;
    const talking = isSpeaking || isTalking;

    // Mouth
    const mT = talking ? mouthOpenness : 0;
    sMouth.current += (mT - sMouth.current) * Math.min(dt * 14, 1);
    if (mouthRef.current) {
      mouthRef.current.scale.y = 0.3 + sMouth.current * 4;
      mouthRef.current.position.y = -sMouth.current * 0.03;
    }
    if (lowerLipRef.current) {
      lowerLipRef.current.position.y = -0.04 - sMouth.current * 0.06;
    }

    // Blink
    blinkT.current += dt;
    if (blinkT.current > 3 + Math.random() * 2) {
      blinkT.current = 0;
      blinkV.current = 1;
    }
    if (blinkV.current > 0) blinkV.current = Math.max(0, blinkV.current - dt * 8);
    const blink = Math.sin(blinkV.current * Math.PI);
    const eyeScale = 1 - blink * 0.85;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = eyeScale;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = eyeScale;

    // Head movement
    hTimer.current += dt;
    if (hTimer.current > 2 + Math.random() * 2.5) {
      hTimer.current = 0;
      hTX.current = (Math.random() - 0.5) * 0.03;
      hTY.current = (Math.random() - 0.5) * 0.025;
    }
    hRX.current += (hTX.current - hRX.current) * dt * 1.2;
    hRY.current += (hTY.current - hRY.current) * dt * 1.2;
    const b = talking ? 1.3 : 1;
    groupRef.current.rotation.x = hRX.current * b;
    groupRef.current.rotation.y = hRY.current * b;
    groupRef.current.rotation.z = Math.sin(t * 0.4) * 0.008;
    groupRef.current.position.y = Math.sin(t * 1.3) * 0.008;

    // Eye look
    eTimer.current += dt;
    if (eTimer.current > 1.5 + Math.random() * 2) {
      eTimer.current = 0;
      eTX.current = (Math.random() - 0.5) * 0.025;
      eTY.current = (Math.random() - 0.5) * 0.015;
    }
    eX.current += (eTX.current - eX.current) * dt * 3;
    eY.current += (eTY.current - eY.current) * dt * 3;
    if (leftPupilRef.current) {
      leftPupilRef.current.position.x = eX.current;
      leftPupilRef.current.position.y = eY.current;
    }
    if (rightPupilRef.current) {
      rightPupilRef.current.position.x = eX.current;
      rightPupilRef.current.position.y = eY.current;
    }

    // Brows
    const browLift = talking ? Math.sin(t * 2.5) * 0.012 : 0;
    if (leftBrowRef.current) leftBrowRef.current.position.y = 0.35 + browLift;
    if (rightBrowRef.current) rightBrowRef.current.position.y = 0.35 + browLift;
  });

  return (
    <group ref={groupRef} scale={0.85}>
      {/* Head */}
      <mesh scale={[1, 1.08, 0.95]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial color={SKIN} roughness={0.55} />
      </mesh>

      {/* Left Eye */}
      <group position={[-0.27, 0.16, 0.87]} ref={leftEyeRef}>
        <mesh>
          <sphereGeometry args={[0.105, 32, 32]} />
          <meshStandardMaterial color="#F0EBE3" roughness={0.2} />
        </mesh>
        <group ref={leftPupilRef}>
          <mesh position={[0, 0, 0.1]}>
            <circleGeometry args={[0.06, 32]} />
            <meshStandardMaterial color={EYE_BROWN} />
          </mesh>
          <mesh position={[0, 0, 0.105]}>
            <circleGeometry args={[0.028, 32]} />
            <meshStandardMaterial color="#000" />
          </mesh>
          <mesh position={[0.015, 0.015, 0.108]}>
            <circleGeometry args={[0.009, 16]} />
            <meshBasicMaterial color="#fff" />
          </mesh>
        </group>
      </group>

      {/* Right Eye */}
      <group position={[0.27, 0.16, 0.87]} ref={rightEyeRef}>
        <mesh>
          <sphereGeometry args={[0.105, 32, 32]} />
          <meshStandardMaterial color="#F0EBE3" roughness={0.2} />
        </mesh>
        <group ref={rightPupilRef}>
          <mesh position={[0, 0, 0.1]}>
            <circleGeometry args={[0.06, 32]} />
            <meshStandardMaterial color={EYE_BROWN} />
          </mesh>
          <mesh position={[0, 0, 0.105]}>
            <circleGeometry args={[0.028, 32]} />
            <meshStandardMaterial color="#000" />
          </mesh>
          <mesh position={[0.015, 0.015, 0.108]}>
            <circleGeometry args={[0.009, 16]} />
            <meshBasicMaterial color="#fff" />
          </mesh>
        </group>
      </group>

      {/* Nose */}
      <mesh position={[0, 0, 0.96]} scale={[0.7, 0.85, 1]}>
        <sphereGeometry args={[0.065, 16, 16]} />
        <meshStandardMaterial color={SKIN_SHADOW} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.06, 0.95]} scale={[1, 0.5, 0.6]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial color={SKIN_SHADOW} roughness={0.6} />
      </mesh>

      {/* Mouth */}
      <group position={[0, -0.33, 0.9]}>
        <mesh ref={mouthRef} position={[0, 0, -0.01]} scale={[1, 0.3, 1]}>
          <planeGeometry args={[0.14, 0.06]} />
          <meshBasicMaterial color="#1a0505" side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.013, 0.12, 4, 12]} />
          <meshStandardMaterial color={LIP} roughness={0.45} />
        </mesh>
        <mesh ref={lowerLipRef} position={[0, -0.04, 0.005]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.011, 0.1, 4, 12]} />
          <meshStandardMaterial color={LIP} roughness={0.45} />
        </mesh>
      </group>

      {/* Eyebrows */}
      <mesh ref={leftBrowRef} position={[-0.27, 0.35, 0.88]} rotation={[0.1, 0, Math.PI / 2 + 0.15]}>
        <capsuleGeometry args={[0.013, 0.11, 4, 8]} />
        <meshStandardMaterial color={HAIR} roughness={0.8} />
      </mesh>
      <mesh ref={rightBrowRef} position={[0.27, 0.35, 0.88]} rotation={[0.1, 0, Math.PI / 2 - 0.15]}>
        <capsuleGeometry args={[0.013, 0.11, 4, 8]} />
        <meshStandardMaterial color={HAIR} roughness={0.8} />
      </mesh>

      {/* Hair - top volume */}
      <mesh position={[0, 0.45, 0.05]} rotation={[-0.15, 0, 0]} scale={[1.12, 0.55, 1.1]}>
        <sphereGeometry args={[0.95, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        <meshStandardMaterial color={HAIR} roughness={0.85} />
      </mesh>
      {/* Hair - sides and back */}
      <mesh position={[0, 0.15, -0.4]} scale={[1.12, 1.05, 0.6]}>
        <sphereGeometry args={[0.88, 32, 32]} />
        <meshStandardMaterial color={HAIR} roughness={0.85} />
      </mesh>
      {/* Hair - fringe/front */}
      <mesh position={[0, 0.55, 0.4]} rotation={[-0.6, 0, 0]} scale={[1.05, 0.25, 0.5]}>
        <sphereGeometry args={[0.85, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color={HAIR} roughness={0.85} />
      </mesh>

      {/* Ears */}
      <mesh position={[-0.93, 0.05, 0]} scale={[0.5, 0.7, 0.4]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color={SKIN_SHADOW} roughness={0.6} />
      </mesh>
      <mesh position={[0.93, 0.05, 0]} scale={[0.5, 0.7, 0.4]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color={SKIN_SHADOW} roughness={0.6} />
      </mesh>

      {/* Neck */}
      <mesh position={[0, -1.15, -0.1]}>
        <cylinderGeometry args={[0.32, 0.38, 0.4, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.6} />
      </mesh>

      {/* Shoulders */}
      <mesh position={[0, -1.5, -0.15]} scale={[2.5, 0.5, 1]}>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshStandardMaterial color="#1a1a3e" roughness={0.7} />
      </mesh>
    </group>
  );
}

export default function Avatar3D() {
  return (
    <div className="w-full h-full" style={{ minHeight: "300px" }}>
      <Canvas
        camera={{ position: [0, -0.2, 5], fov: 45 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={["#0a0a1a"]} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 3, 5]} intensity={1.2} color="#fff5ee" />
        <directionalLight position={[-3, 1, 3]} intensity={0.35} color="#a78bfa" />
        <pointLight position={[0, -2, 4]} intensity={0.3} color="#818cf8" />
        <Head />
      </Canvas>
    </div>
  );
}
