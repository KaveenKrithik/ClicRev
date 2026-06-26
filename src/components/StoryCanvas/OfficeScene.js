'use client';

import React, { useRef, useLayoutEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Helper to create the exterior building facade using InstancedMesh
function SkyscraperFacade() {
  const meshRef = useRef();
  
  // 20 rows, 10 columns of glass panels
  const rows = 20;
  const cols = 14;
  const count = rows * cols;
  
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    if (!meshRef.current) return;
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2) * 4.2 + 2.1;
        const y = r * 6.2 + 10;
        const z = 50; 

        dummy.position.set(x, y, z);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i++, dummy.matrix);
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <boxGeometry args={[4, 6, 0.5]} />
      <meshPhysicalMaterial 
        color="#05101c"
        metalness={0.9}
        roughness={0.1}
        transmission={0.2}
      />
    </instancedMesh>
  );
}

export default function OfficeScene() {
  const progressRef = useRef(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useLayoutEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);

    const st = ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        gsap.to(progressRef, {
          current: self.progress,
          duration: 1.2,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      }
    });

    return () => {
      mq.removeEventListener('change', handler);
      st.kill();
    };
  }, []);

  // Cinematic Waypoints - targeting the 3D structures directly
  // 1. (0%) Intro: Looking up at the dark blue skyscraper facade. Text sits over the skyscraper.
  // 2. (33%) "What we do" (Right-aligned): Looking right towards a glowing desk cluster. Text sits over the desks.
  // 3. (66%) "Results" (Left-aligned): Looking left directly at the glowing data screen. Text sits over the screen.
  // 4. (100%) "CTA" (Centered): Looking straight down the boardroom table towards the window. Text sits over the table.
  const cameraPath = useMemo(() => [
    { pos: new THREE.Vector3(0, 2, 90), lookAt: new THREE.Vector3(0, 30, 50), fov: 45, roll: 0 },
    { pos: new THREE.Vector3(0, 5, 20), lookAt: new THREE.Vector3(10, 3, 5), fov: 60, roll: 0.05 },
    { pos: new THREE.Vector3(5, 5, -5), lookAt: new THREE.Vector3(-15, 5, -15), fov: 70, roll: -0.05 },
    { pos: new THREE.Vector3(0, 6, -25), lookAt: new THREE.Vector3(0, 3, -45), fov: 50, roll: 0 }
  ], []);

  const currentPos = new THREE.Vector3(0, 2, 90);
  const currentLookAt = new THREE.Vector3(0, 30, 50);

  useFrame((state) => {
    if (prefersReducedMotion) return;

    let p = progressRef.current;
    const segment = p * 3;
    const index = Math.floor(segment);
    const t = segment - index;

    let targetPos = new THREE.Vector3();
    let targetLookAt = new THREE.Vector3();
    let targetFov = 45;
    let targetRoll = 0;

    if (index >= 3) {
      targetPos.copy(cameraPath[3].pos);
      targetLookAt.copy(cameraPath[3].lookAt);
      targetFov = cameraPath[3].fov;
      targetRoll = cameraPath[3].roll;
    } else {
      const p1 = cameraPath[index];
      const p2 = cameraPath[index + 1];
      const easeT = -(Math.cos(Math.PI * t) - 1) / 2;

      targetPos.lerpVectors(p1.pos, p2.pos, easeT);
      targetLookAt.lerpVectors(p1.lookAt, p2.lookAt, easeT);
      targetFov = THREE.MathUtils.lerp(p1.fov, p2.fov, easeT);
      targetRoll = THREE.MathUtils.lerp(p1.roll, p2.roll, easeT);
    }

    const time = state.clock.getElapsedTime();
    targetPos.y += Math.sin(time * 1.2) * 0.2;
    targetPos.x += Math.cos(time * 0.8) * 0.1;

    currentPos.lerp(targetPos, 0.08);
    currentLookAt.lerp(targetLookAt, 0.08);

    state.camera.position.copy(currentPos);
    state.camera.lookAt(currentLookAt);
    state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, 0.1);
    state.camera.rotateZ(targetRoll);
    state.camera.updateProjectionMatrix();
  });

  return (
    <group>
      {/* --- MOODY, SLEEK LIGHTING --- */}
      <ambientLight intensity={0.2} color="#ffffff" />
      <directionalLight position={[20, 50, 80]} intensity={1.5} color="#aaccff" />
      
      {/* Interior Accents */}
      <pointLight position={[10, 8, 5]} intensity={5} color="#0066ff" distance={30} />
      <pointLight position={[-15, 5, -10]} intensity={8} color="#E31B23" distance={30} />
      <pointLight position={[0, 8, -35]} intensity={4} color="#ffffff" distance={20} />

      {/* --- EXTERIOR --- */}
      <mesh position={[0, 0, 80]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[100, 60]} />
        <meshStandardMaterial color="#050505" roughness={0.9} />
      </mesh>
      
      <SkyscraperFacade />

      {/* --- INTERIOR --- */}
      {/* Dark sleek floors and ceilings so the text pops */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 100]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.1} metalness={0.6} />
      </mesh>
      
      <mesh position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 100]} />
        <meshStandardMaterial color="#050505" roughness={0.9} />
      </mesh>

      <mesh position={[-20, 5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[100, 10]} />
        <meshStandardMaterial color="#111111" roughness={0.5} />
      </mesh>
      <mesh position={[20, 5, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[100, 10]} />
        <meshStandardMaterial color="#111111" roughness={0.5} />
      </mesh>

      {/* Workstations (Positioned on the RIGHT, camera looks here at 33%) */}
      {[-1, 0, 1].map((row) => (
        <group key={row} position={[10, 0, row * -8 + 10]}>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[4, 0.1, 2]} />
            <meshStandardMaterial color="#222" roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.0, -0.5]} rotation={[0.1, 0, 0]}>
            <boxGeometry args={[1.8, 1, 0.05]} />
            <meshStandardMaterial color="#111" emissive="#0066ff" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}

      {/* Analytics Hub: Massive Curved Data Screen (Positioned on the LEFT, camera looks here at 66%) */}
      <mesh position={[-15, 5, -15]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[10, 10, 8, 32, 1, true, 0, Math.PI / 1.5]} />
        <meshStandardMaterial color="#111" emissive="#E31B23" emissiveIntensity={0.6} side={THREE.DoubleSide} wireframe />
      </mesh>
      
      <mesh position={[-15, 5, -15]} rotation={[0, Math.PI / 4, 0]}>
        <cylinderGeometry args={[10.2, 10.2, 8.2, 32, 1, true, 0, Math.PI / 1.5]} />
        <meshStandardMaterial color="#050505" opacity={0.8} transparent side={THREE.DoubleSide} />
      </mesh>

      {/* Holograms near screen */}
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh 
          key={i} 
          position={[
            -15 + (Math.random() - 0.5) * 8, 
            Math.random() * 6 + 2, 
            -15 + (Math.random() - 0.5) * 8
          ]}
        >
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshBasicMaterial color={Math.random() > 0.5 ? "#E31B23" : "#0066ff"} />
        </mesh>
      ))}

      {/* Boardroom (Centered CTA, camera looks straight down the table at 100%) */}
      <mesh position={[0, 2.5, -35]}>
        <boxGeometry args={[6, 0.2, 14]} />
        <meshStandardMaterial color="#111" roughness={0.1} metalness={0.8} />
      </mesh>

      {/* Glowing centerpiece on the table */}
      <mesh position={[0, 2.7, -35]}>
        <boxGeometry args={[0.5, 0.1, 8]} />
        <meshStandardMaterial color="#E31B23" emissive="#E31B23" emissiveIntensity={1} />
      </mesh>

      {/* Back Window */}
      <mesh position={[0, 5, -50]}>
        <planeGeometry args={[60, 10]} />
        <meshStandardMaterial color="#0a1526" emissive="#05101c" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}
