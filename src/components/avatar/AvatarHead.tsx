"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useAvatarStore } from "@/stores/avatarStore";
import { EMOTION_EXPRESSIONS, lerpExpression, FacialExpression } from "@/lib/emotionMap";

export function AvatarHead() {
  const groupRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const leftPupilRef = useRef<THREE.Mesh>(null);
  const rightPupilRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);
  const leftLidRef = useRef<THREE.Mesh>(null);
  const rightLidRef = useRef<THREE.Mesh>(null);

  const currentExpression = useRef<FacialExpression>({
    mouthSmile: 0, mouthOpen: 0, eyeSquint: 0, eyeWide: 0,
    browUp: 0, browDown: 0, browFurrow: 0,
  });

  const blinkTimer = useRef(0);
  const blinkState = useRef(0);
  const idleTimer = useRef(0);

  const { targetExpression, isTalking, mouthOpenness } = useAvatarStore();

  const skinMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#f5d0b0"),
    roughness: 0.6,
    metalness: 0.05,
  }), []);

  const lipMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#d4847a"),
    roughness: 0.4,
    metalness: 0.05,
  }), []);

  const eyeWhiteMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#fafafa"),
    roughness: 0.2,
    metalness: 0.0,
  }), []);

  const pupilMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#2a1a0e"),
    roughness: 0.1,
    metalness: 0.2,
  }), []);

  const irisMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#5a3825"),
    roughness: 0.15,
    metalness: 0.1,
  }), []);

  const browMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#3a2415"),
    roughness: 0.8,
    metalness: 0.0,
  }), []);

  const hairMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: new THREE.Color("#1a0f0a"),
    roughness: 0.7,
    metalness: 0.1,
  }), []);

  useFrame((_, delta) => {
    const expr = currentExpression.current;
    const target = targetExpression;
    const lerpSpeed = 3.0 * delta;

    currentExpression.current = lerpExpression(expr, target, Math.min(lerpSpeed, 1));

    // Blinking
    blinkTimer.current += delta;
    if (blinkTimer.current > 3 + Math.random() * 2) {
      blinkTimer.current = 0;
      blinkState.current = 1;
    }
    if (blinkState.current > 0) {
      blinkState.current -= delta * 8;
      if (blinkState.current < 0) blinkState.current = 0;
    }

    const blinkAmount = Math.sin(blinkState.current * Math.PI);
    const eyeSquint = currentExpression.current.eyeSquint;
    const eyeWide = currentExpression.current.eyeWide;
    const lidScale = Math.max(0, 1 - blinkAmount - eyeSquint * 0.5 + eyeWide * 0.3);

    if (leftLidRef.current) leftLidRef.current.scale.y = lidScale;
    if (rightLidRef.current) rightLidRef.current.scale.y = lidScale;

    // Eye scale for wide/squint
    const eyeScaleY = 1 + eyeWide * 0.2 - eyeSquint * 0.2;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = eyeScaleY;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = eyeScaleY;

    // Mouth animation
    if (mouthRef.current) {
      const smile = currentExpression.current.mouthSmile;
      const open = isTalking ? mouthOpenness * 0.15 : currentExpression.current.mouthOpen * 0.12;

      mouthRef.current.scale.x = 1 + Math.abs(smile) * 0.3;
      mouthRef.current.scale.y = 0.3 + open + (smile > 0 ? smile * 0.1 : 0);
      mouthRef.current.position.y = -0.42 - open * 0.5;

      // Curve the mouth for smile/frown
      if (smile > 0) {
        mouthRef.current.rotation.x = smile * 0.2;
      } else {
        mouthRef.current.rotation.x = smile * 0.15;
      }
    }

    // Eyebrows
    const browUp = currentExpression.current.browUp;
    const browDown = currentExpression.current.browDown;
    const browFurrow = currentExpression.current.browFurrow;

    const browY = 0.38 + browUp * 0.08 - browDown * 0.05;
    const browRotation = browFurrow * 0.15;

    if (leftBrowRef.current) {
      leftBrowRef.current.position.y = browY;
      leftBrowRef.current.rotation.z = browRotation;
    }
    if (rightBrowRef.current) {
      rightBrowRef.current.position.y = browY;
      rightBrowRef.current.rotation.z = -browRotation;
    }

    // Idle head movement
    idleTimer.current += delta * 0.5;
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(idleTimer.current) * 0.03;
      groupRef.current.rotation.x = Math.sin(idleTimer.current * 0.7) * 0.02;
      groupRef.current.position.y = Math.sin(idleTimer.current * 1.2) * 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Head */}
      <mesh material={skinMaterial}>
        <sphereGeometry args={[0.75, 64, 64]} />
      </mesh>

      {/* Forehead / slight oval shape */}
      <mesh position={[0, 0.15, 0]} material={skinMaterial} scale={[1, 1.15, 0.95]}>
        <sphereGeometry args={[0.74, 64, 64]} />
      </mesh>

      {/* Jaw / chin */}
      <mesh position={[0, -0.35, 0.1]} material={skinMaterial} scale={[0.6, 0.45, 0.55]}>
        <sphereGeometry args={[0.6, 32, 32]} />
      </mesh>

      {/* Nose */}
      <mesh position={[0, -0.08, 0.7]} material={skinMaterial} scale={[0.12, 0.15, 0.15]}>
        <sphereGeometry args={[1, 16, 16]} />
      </mesh>
      <mesh position={[0, -0.14, 0.68]} material={skinMaterial} scale={[0.18, 0.08, 0.1]}>
        <sphereGeometry args={[1, 16, 16]} />
      </mesh>

      {/* Left Eye */}
      <group position={[-0.25, 0.12, 0.58]}>
        <mesh ref={leftEyeRef} material={eyeWhiteMaterial}>
          <sphereGeometry args={[0.12, 32, 32]} />
        </mesh>
        {/* Iris */}
        <mesh position={[0, 0, 0.08]} material={irisMaterial}>
          <sphereGeometry args={[0.07, 32, 32]} />
        </mesh>
        {/* Pupil */}
        <mesh ref={leftPupilRef} position={[0, 0, 0.1]} material={pupilMaterial}>
          <sphereGeometry args={[0.04, 16, 16]} />
        </mesh>
        {/* Eye highlight */}
        <mesh position={[0.02, 0.03, 0.115]}>
          <sphereGeometry args={[0.015, 8, 8]} />
          <meshBasicMaterial color="white" />
        </mesh>
        {/* Eyelid (for blinking) */}
        <mesh ref={leftLidRef} position={[0, 0.06, 0.02]} material={skinMaterial}>
          <boxGeometry args={[0.28, 0.12, 0.15]} />
        </mesh>
      </group>

      {/* Right Eye */}
      <group position={[0.25, 0.12, 0.58]}>
        <mesh ref={rightEyeRef} material={eyeWhiteMaterial}>
          <sphereGeometry args={[0.12, 32, 32]} />
        </mesh>
        {/* Iris */}
        <mesh position={[0, 0, 0.08]} material={irisMaterial}>
          <sphereGeometry args={[0.07, 32, 32]} />
        </mesh>
        {/* Pupil */}
        <mesh ref={rightPupilRef} position={[0, 0, 0.1]} material={pupilMaterial}>
          <sphereGeometry args={[0.04, 16, 16]} />
        </mesh>
        {/* Eye highlight */}
        <mesh position={[0.02, 0.03, 0.115]}>
          <sphereGeometry args={[0.015, 8, 8]} />
          <meshBasicMaterial color="white" />
        </mesh>
        {/* Eyelid (for blinking) */}
        <mesh ref={rightLidRef} position={[0, 0.06, 0.02]} material={skinMaterial}>
          <boxGeometry args={[0.28, 0.12, 0.15]} />
        </mesh>
      </group>

      {/* Left Eyebrow */}
      <mesh ref={leftBrowRef} position={[-0.25, 0.38, 0.6]} material={browMaterial}>
        <boxGeometry args={[0.22, 0.035, 0.05]} />
      </mesh>

      {/* Right Eyebrow */}
      <mesh ref={rightBrowRef} position={[0.25, 0.38, 0.6]} material={browMaterial}>
        <boxGeometry args={[0.22, 0.035, 0.05]} />
      </mesh>

      {/* Mouth */}
      <mesh ref={mouthRef} position={[0, -0.42, 0.62]} material={lipMaterial}>
        <sphereGeometry args={[0.12, 32, 16, 0, Math.PI * 2, 0, Math.PI]} />
      </mesh>

      {/* Upper lip */}
      <mesh position={[0, -0.37, 0.64]} material={lipMaterial} scale={[1.1, 0.5, 0.8]}>
        <sphereGeometry args={[0.08, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
      </mesh>

      {/* Hair */}
      <mesh position={[0, 0.35, -0.05]} material={hairMaterial} scale={[1.05, 0.85, 1.0]}>
        <sphereGeometry args={[0.72, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
      </mesh>

      {/* Hair sides */}
      <mesh position={[-0.65, 0.05, 0]} material={hairMaterial} scale={[0.25, 0.6, 0.7]}>
        <sphereGeometry args={[0.5, 16, 16]} />
      </mesh>
      <mesh position={[0.65, 0.05, 0]} material={hairMaterial} scale={[0.25, 0.6, 0.7]}>
        <sphereGeometry args={[0.5, 16, 16]} />
      </mesh>

      {/* Ears */}
      <mesh position={[-0.7, 0.05, 0]} material={skinMaterial} scale={[0.12, 0.18, 0.1]}>
        <sphereGeometry args={[1, 16, 16]} />
      </mesh>
      <mesh position={[0.7, 0.05, 0]} material={skinMaterial} scale={[0.12, 0.18, 0.1]}>
        <sphereGeometry args={[1, 16, 16]} />
      </mesh>

      {/* Neck */}
      <mesh position={[0, -0.85, -0.05]} material={skinMaterial}>
        <cylinderGeometry args={[0.2, 0.22, 0.4, 16]} />
      </mesh>
    </group>
  );
}
