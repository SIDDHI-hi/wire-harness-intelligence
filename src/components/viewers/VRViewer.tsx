// ===================================================================
// VRViewer.tsx — WebXR Mixed Reality Wire Harness Workspace
//
// Flow:
//   1. User clicks "Enter Mixed Reality" → immersive-ar with passthrough
//   2. Floating panel: "Select the workspace"
//   3. User points controller → clicks select on 4 corners of a rectangle
//   4. Wooden board materializes at the selected region
//   5. 3D harness model lays flat on the board, wires visible from above
//   6. "Reset Workspace" floating button available at all times
//
// Quest-safe: no shadows, no HDR, alpha:true for passthrough,
// minimal particles, direct GLTFLoader (no useGLTF blob issues)
// ===================================================================
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { XR, createXRStore } from '@react-three/xr';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Glasses, Download, RotateCcw,
  Shield, AlertTriangle,
  Box as BoxIcon, Zap, Globe, Info,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { generateHarnessGLB, downloadGLB } from '../../utils/glbGenerator';

// ══════════════════════════════════════════════════
//  XR Store — AR passthrough for mixed reality
// ══════════════════════════════════════════════════
const xrStore = createXRStore({
  hand: false,             // Disable hand tracking (crashes older Quest)
  controller: true,        // Enable controller rendering
  screenInput: true,       // Allow screen touches as fallback
  gaze: false,             // No gaze interaction
  transientPointer: true,  // Allow transient pointer (screen-based AR)
});

// ══════════════════════════════════════════════════
//  Types
// ══════════════════════════════════════════════════
type WorkspaceState = 'idle' | 'placing' | 'confirming' | 'complete';

interface WorkspaceCorner {
  position: THREE.Vector3;
  timestamp: number;
}

interface SelectedComponent {
  name: string;
  type: 'connector' | 'wire' | 'splice' | 'other';
  label: string;
  details: Record<string, string>;
  worldPosition: THREE.Vector3;
}

// ══════════════════════════════════════════════════
//  VR Scene Sub-Components
// ══════════════════════════════════════════════════

/**
 * Loads a GLB model directly via GLTFLoader.
 * useGLTF can break with blob: URLs in WebXR context.
 */
function useGLBScene(url: string | null): THREE.Group | null {
  const [scene, setScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    if (!url) { setScene(null); return; }

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        // Dispose previous scene
        if (scene) {
          scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.geometry?.dispose();
              if (Array.isArray(obj.material)) {
                obj.material.forEach((m) => m.dispose());
              } else {
                obj.material?.dispose();
              }
            }
          });
        }
        setScene(gltf.scene);
      },
      undefined,
      (err) => console.error('[VRViewer] GLB load error:', err)
    );
  }, [url]);

  return scene;
}


// ══════════════════════════════════════════════════
//  MR Workspace Components (inside XR session)
// ══════════════════════════════════════════════════

/**
 * Floating VR text panel — displays instructions, confirmations, status.
 */
function VRPanel({
  text,
  subText,
  color = '#22d3ee',
  position = [0, 1.6, -1.5] as [number, number, number],
  width = 1.8,
  height = 0.5,
}: {
  text: string;
  subText?: string;
  color?: string;
  position?: [number, number, number];
  width?: number;
  height?: number;
}) {
  const groupRef = useRef<THREE.Group>(null);

  // Gentle floating animation
  useFrame((state: any) => {
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.2) * 0.015;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Background */}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color="#0a0f1a" transparent opacity={0.92} side={THREE.DoubleSide} />
      </mesh>
      {/* Border glow */}
      <mesh position={[0, 0, -0.001]}>
        <planeGeometry args={[width + 0.04, height + 0.04]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* Main text */}
      <Text
        position={[0, subText ? 0.06 : 0, 0.005]}
        fontSize={0.07}
        color={color}
        anchorX="center"
        anchorY="middle"
        maxWidth={width - 0.2}
      >
        {text}
      </Text>
      {/* Sub text */}
      {subText && (
        <Text
          position={[0, -0.1, 0.005]}
          fontSize={0.045}
          color="#8A7F70"
          anchorX="center"
          anchorY="middle"
          maxWidth={width - 0.2}
        >
          {subText}
        </Text>
      )}
    </group>
  );
}

/**
 * Clickable floating button in VR (rendered as a 3D mesh).
 */
function VRButton3D({
  label,
  position = [0, 0, 0] as [number, number, number],
  onClick,
  color = '#E8572A',
  width = 0.5,
  height = 0.14,
}: {
  label: string;
  position?: [number, number, number];
  onClick: () => void;
  color?: string;
  width?: number;
  height?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          color={hovered ? '#F07A52' : color}
          transparent
          opacity={hovered ? 1 : 0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Text
        position={[0, 0, 0.005]}
        fontSize={0.04}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {label}
      </Text>
    </group>
  );
}

/**
 * Corner marker — small sphere placed at each selected point.
 */
function CornerMarker({ position, index }: { position: THREE.Vector3; index: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state: any) => {
    if (ref.current) {
      // Gentle pulse
      const s = 1 + Math.sin(state.clock.elapsedTime * 3 + index) * 0.15;
      ref.current.scale.setScalar(s);
    }
  });

  return (
    <group position={position}>
      {/* Main sphere */}
      <mesh ref={ref}>
        <sphereGeometry args={[0.025, 16, 16]} />
        <meshBasicMaterial color="#E8572A" />
      </mesh>
      {/* Ring around base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[0.03, 0.05, 32]} />
        <meshBasicMaterial color="#E8572A" transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* Index number */}
      <Text
        position={[0, 0.06, 0]}
        fontSize={0.03}
        color="#F07A52"
        anchorX="center"
        anchorY="middle"
      >
        {String(index + 1)}
      </Text>
    </group>
  );
}

/**
 * Line connecting placed corners, showing the outline of the rectangle.
 */
function CornerLines({ corners }: { corners: WorkspaceCorner[] }) {
  const lineRef = useRef<THREE.Line>(null);

  useEffect(() => {
    if (!lineRef.current || corners.length < 2) return;

    const points = corners.map(c => c.position.clone());
    // Close the shape if we have 4 corners
    if (corners.length === 4) {
      points.push(corners[0].position.clone());
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    lineRef.current.geometry.dispose();
    lineRef.current.geometry = geometry;
  }, [corners]);

  if (corners.length < 2) return null;

  return (
    // @ts-ignore — Three.js line element
    <line ref={lineRef}>
      <bufferGeometry />
      <lineBasicMaterial color="#E8572A" linewidth={2} transparent opacity={0.8} />
    </line>
  );
}

/**
 * Procedural wooden board mesh — textured with warm brown tones.
 */
function WoodenBoard({
  corners,
  boardCenter,
  boardWidth,
  boardDepth,
}: {
  corners: WorkspaceCorner[];
  boardCenter: THREE.Vector3;
  boardWidth: number;
  boardDepth: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Create a procedural wood-grain texture
  const woodTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Base wood color
    ctx.fillStyle = '#8B6914';
    ctx.fillRect(0, 0, 512, 512);

    // Wood grain lines
    for (let i = 0; i < 80; i++) {
      const y = Math.random() * 512;
      const w = Math.random() * 3 + 0.5;
      const alpha = Math.random() * 0.3 + 0.05;
      ctx.strokeStyle = `rgba(60, 40, 10, ${alpha})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(0, y);
      // Wavy line
      for (let x = 0; x < 512; x += 8) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 3);
      }
      ctx.stroke();
    }

    // Knots
    for (let i = 0; i < 4; i++) {
      const kx = Math.random() * 512;
      const ky = Math.random() * 512;
      const kr = Math.random() * 15 + 8;
      const grad = ctx.createRadialGradient(kx, ky, 0, kx, ky, kr);
      grad.addColorStop(0, 'rgba(50, 30, 5, 0.6)');
      grad.addColorStop(1, 'rgba(80, 55, 15, 0.2)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(kx, ky, kr, kr * 0.7, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  }, []);

  // Calculate rotation to align board along the rectangle's primary axis
  const rotation = useMemo(() => {
    if (corners.length < 2) return new THREE.Euler(-Math.PI / 2, 0, 0);
    const dir = new THREE.Vector3().subVectors(corners[1].position, corners[0].position);
    const angle = Math.atan2(dir.z, dir.x);
    return new THREE.Euler(-Math.PI / 2, 0, -angle);
  }, [corners]);

  return (
    <mesh
      ref={meshRef}
      position={[boardCenter.x, boardCenter.y - 0.008, boardCenter.z]}
      rotation={rotation}
    >
      <boxGeometry args={[boardWidth, boardDepth, 0.015]} />
      <meshStandardMaterial
        map={woodTexture}
        color="#A67C3D"
        roughness={0.75}
        metalness={0.05}
      />
    </mesh>
  );
}

/**
 * Parse mesh name / userData into a SelectedComponent.
 */
function parseMeshToComponent(mesh: THREE.Object3D, hitPoint: THREE.Vector3): SelectedComponent {
  const name = mesh.name || 'Unknown';
  const ud = (mesh.userData || {}) as Record<string, any>;
  const details: Record<string, string> = {};

  let type: SelectedComponent['type'] = 'other';
  let label = name;

  if (name.startsWith('Connector_')) {
    type = 'connector';
    label = ud.label || name.replace('Connector_', '');
    if (ud.type) details['Type'] = ud.type;
    if (ud.id) details['ID'] = ud.id;
  } else if (name.startsWith('Splice_')) {
    type = 'splice';
    label = ud.label || name.replace('Splice_', '');
    if (ud.type) details['Type'] = ud.type;
  } else if (name.startsWith('Wire_')) {
    type = 'wire';
    label = name.replace('Wire_', '').replace(/_/g, ' ');
    if (ud.from) details['From'] = ud.from;
    if (ud.to) details['To'] = ud.to;
    if (ud.color) details['Color'] = ud.color;
    if (ud.gauge) details['Gauge'] = ud.gauge;
    if (ud.wireId) details['Wire ID'] = ud.wireId;
  } else {
    // Generic mesh (pin, accent, base plate, etc.)
    label = name.replace(/_/g, ' ');
    if (ud.label) details['Label'] = ud.label;
  }

  return { name, type, label, details, worldPosition: hitPoint.clone() };
}

/**
 * Flat harness model — laid flat on the wooden board in XZ plane.
 * Supports tap-to-select: clicking a mesh highlights it and calls onSelect.
 */
function FlatHarnessModel({
  url,
  boardCenter,
  boardWidth,
  boardDepth,
  boardRotationY,
  selectedMeshName,
  onSelect,
}: {
  url: string;
  boardCenter: THREE.Vector3;
  boardWidth: number;
  boardDepth: number;
  boardRotationY: number;
  selectedMeshName: string | null;
  onSelect: (component: SelectedComponent | null) => void;
}) {
  const glbScene = useGLBScene(url);
  const groupRef = useRef<THREE.Group>(null);
  const prevHighlightRef = useRef<{ mesh: THREE.Mesh; origEmissive: THREE.Color; origEmissiveIntensity: number } | null>(null);

  // Calculate scale + position to fit model flat on the board
  const { scale, offset } = useMemo(() => {
    if (!glbScene) return { scale: 1, offset: new THREE.Vector3() };

    const box = new THREE.Box3().setFromObject(glbScene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    const modelW = size.x;
    const modelH = size.y;

    const margin = 0.9;
    const scaleX = (boardWidth * margin) / modelW;
    const scaleZ = (boardDepth * margin) / modelH;
    const s = Math.min(scaleX, scaleZ, 2.0);

    return {
      scale: s,
      offset: center.multiplyScalar(-s),
    };
  }, [glbScene, boardWidth, boardDepth]);

  // Apply/remove highlight when selectedMeshName changes
  useEffect(() => {
    if (!glbScene) return;

    // Remove previous highlight
    if (prevHighlightRef.current) {
      const { mesh, origEmissive, origEmissiveIntensity } = prevHighlightRef.current;
      if (mesh.material && mesh.material instanceof THREE.MeshStandardMaterial) {
        mesh.material.emissive.copy(origEmissive);
        mesh.material.emissiveIntensity = origEmissiveIntensity;
      }
      prevHighlightRef.current = null;
    }

    // Apply new highlight
    if (selectedMeshName) {
      glbScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.name === selectedMeshName) {
          const mat = obj.material;
          if (mat instanceof THREE.MeshStandardMaterial) {
            prevHighlightRef.current = {
              mesh: obj,
              origEmissive: mat.emissive.clone(),
              origEmissiveIntensity: mat.emissiveIntensity,
            };
            mat.emissive.set('#E8572A');
            mat.emissiveIntensity = 1.5;
          }
        }
      });
    }
  }, [selectedMeshName, glbScene]);

  // Handle click on any mesh within the model
  const handleClick = useCallback((e: any) => {
    e.stopPropagation();
    const hitMesh = e.object;
    if (!hitMesh || !hitMesh.name || hitMesh.name === 'BasePlate') {
      onSelect(null);
      return;
    }
    const comp = parseMeshToComponent(hitMesh, e.point);
    onSelect(comp);
  }, [onSelect]);

  if (!glbScene) return null;

  return (
    <group
      ref={groupRef}
      position={[boardCenter.x, boardCenter.y + 0.015, boardCenter.z]}
      rotation={[-Math.PI / 2, 0, boardRotationY]}
      onClick={handleClick}
    >
      <group position={[offset.x, offset.y, 0]} scale={[scale, scale, scale]}>
        <primitive object={glbScene} />
      </group>
    </group>
  );
}

/**
 * Invisible ground plane for controller raycasting.
 * Positioned at y=0 (floor level). When the user clicks, we
 * get the intersection point and place a corner.
 */
function GroundPlane({ onPlaceCorner, active }: { onPlaceCorner: (point: THREE.Vector3) => void; active: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);

  if (!active) return null;

  return (
    <mesh
      ref={meshRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        // Use the intersection point from the raycaster
        onPlaceCorner(e.point.clone());
      }}
      visible={false}
    >
      <planeGeometry args={[50, 50]} />
      <meshBasicMaterial transparent opacity={0} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ══════════════════════════════════════════════════
//  MR Workspace Scene (the main XR experience)
// ══════════════════════════════════════════════════
function MRWorkspaceScene({
  glbUrl,
  glbStats,
}: {
  glbUrl: string;
  glbStats: { connectorCount: number; wireCount: number; fileSizeKB: number } | null;
}) {
  const [workspaceState, setWorkspaceState] = useState<WorkspaceState>('idle');
  const [corners, setCorners] = useState<WorkspaceCorner[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<SelectedComponent | null>(null);

  // Timeout ref for auto-clearing errors
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Board geometry (computed when 4 corners placed)
  const boardGeometry = useMemo(() => {
    if (corners.length < 4) return null;

    const center = new THREE.Vector3();
    corners.forEach(c => center.add(c.position));
    center.divideScalar(4);

    // Calculate width/depth from the corners
    // Use distance between corner 0-1 as width, 1-2 as depth
    const width = corners[0].position.distanceTo(corners[1].position);
    const depth = corners[1].position.distanceTo(corners[2].position);

    // Rotation angle
    const dir = new THREE.Vector3().subVectors(corners[1].position, corners[0].position);
    const rotY = Math.atan2(dir.z, dir.x);

    return { center, width, depth, rotY };
  }, [corners]);

  // Show error with auto-clear
  const showError = useCallback((msg: string) => {
    setError(msg);
    if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    errorTimeoutRef.current = setTimeout(() => setError(null), 4000);
  }, []);

  // Validate corner placement
  const validateCorner = useCallback((point: THREE.Vector3): boolean => {
    // Reject points that are too far from previous corners
    if (corners.length > 0) {
      const lastCorner = corners[corners.length - 1].position;
      const dist = point.distanceTo(lastCorner);

      if (dist < 0.05) {
        showError('Too close to the previous corner. Move further.');
        return false;
      }
      if (dist > 3.0) {
        showError('Too far from the previous corner (max 3m).');
        return false;
      }
    }

    // Check that the point is in a reasonable y-range (table height)
    if (point.y < -0.5 || point.y > 2.0) {
      showError('Point seems to be off a table surface. Try again.');
      return false;
    }

    // For 4th corner, check that the shape is roughly rectangular
    if (corners.length === 3) {
      const totalArea = computeQuadArea([...corners.map(c => c.position), point]);
      if (totalArea < 0.01) {
        showError('Selected area is too small. Choose wider corners.');
        return false;
      }
      if (totalArea > 9.0) {
        showError('Selected area is too large (max 3m²). Choose closer corners.');
        return false;
      }
    }

    return true;
  }, [corners, showError]);

  // Handle corner placement
  const handlePlaceCorner = useCallback((point: THREE.Vector3) => {
    if (workspaceState !== 'placing' || corners.length >= 4) return;

    if (!validateCorner(point)) return;

    const newCorners = [...corners, { position: point, timestamp: Date.now() }];
    setCorners(newCorners);

    if (newCorners.length === 4) {
      setWorkspaceState('confirming');
    }
  }, [workspaceState, corners, validateCorner]);

  // Reset entire workspace
  const handleReset = useCallback(() => {
    setCorners([]);
    setWorkspaceState('idle');
    setError(null);
  }, []);

  // Confirm workspace
  const handleConfirm = useCallback(() => {
    setWorkspaceState('complete');
    setError(null);
  }, []);

  // Undo last corner
  const handleUndo = useCallback(() => {
    if (corners.length > 0) {
      setCorners(prev => prev.slice(0, -1));
      if (workspaceState === 'confirming') {
        setWorkspaceState('placing');
      }
    }
  }, [corners, workspaceState]);

  // Start placing
  const handleStartPlacing = useCallback(() => {
    setWorkspaceState('placing');
    setCorners([]);
    setError(null);
  }, []);

  return (
    <>
      {/* ── Ambient lighting for MR ── */}
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 5, 3]} intensity={0.6} />

      {/* ── Ground plane for raycasting (invisible) ── */}
      <GroundPlane
        onPlaceCorner={handlePlaceCorner}
        active={workspaceState === 'placing'}
      />

      {/* ── Corner markers ── */}
      {corners.map((corner, i) => (
        <CornerMarker key={i} position={corner.position} index={i} />
      ))}

      {/* ── Corner connecting lines ── */}
      <CornerLines corners={corners} />

      {/* ── STATE: idle — Show welcome & instructions ── */}
      {workspaceState === 'idle' && (
        <>
          <VRPanel
            text="Select the Workspace"
            subText="Point your controller at a flat surface and click the trigger to place 4 corners of your assembly area."
            color="#E8572A"
            position={[0, 1.5, -1.2]}
            width={2.0}
            height={0.55}
          />
          <VRButton3D
            label="BEGIN SETUP"
            position={[0, 1.1, -1.2]}
            onClick={handleStartPlacing}
            color="#E8572A"
            width={0.55}
          />
          {glbStats && (
            <VRPanel
              text={`Model: ${glbStats.connectorCount} Connectors · ${glbStats.wireCount} Wires · ${glbStats.fileSizeKB}KB`}
              color="#22d3ee"
              position={[0, 0.95, -1.2]}
              width={2.0}
              height={0.2}
            />
          )}
        </>
      )}

      {/* ── STATE: placing — Show progress & instructions ── */}
      {workspaceState === 'placing' && (
        <>
          <VRPanel
            text={`Corner ${corners.length + 1} of 4`}
            subText={
              corners.length === 0
                ? 'Point at the TOP-LEFT corner of your work surface and click the trigger.'
                : corners.length === 1
                ? 'Now point at the TOP-RIGHT corner.'
                : corners.length === 2
                ? 'Point at the BOTTOM-RIGHT corner.'
                : 'Point at the BOTTOM-LEFT corner to complete the rectangle.'
            }
            color="#f59e0b"
            position={[0, 1.5, -1.2]}
            width={2.0}
            height={0.55}
          />
          {/* Progress indicators */}
          <group position={[0, 1.15, -1.2]}>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} position={[(i - 1.5) * 0.12, 0, 0]}>
                <sphereGeometry args={[0.02, 16, 16]} />
                <meshBasicMaterial
                  color={i < corners.length ? '#E8572A' : '#333333'}
                  transparent
                  opacity={i < corners.length ? 1 : 0.4}
                />
              </mesh>
            ))}
          </group>
          {/* Undo button */}
          {corners.length > 0 && (
            <VRButton3D
              label="UNDO"
              position={[-0.35, 1.05, -1.2]}
              onClick={handleUndo}
              color="#6b7280"
              width={0.3}
            />
          )}
          {/* Cancel button */}
          <VRButton3D
            label="CANCEL"
            position={[0.35, 1.05, -1.2]}
            onClick={handleReset}
            color="#991b1b"
            width={0.3}
          />
        </>
      )}

      {/* ── STATE: confirming — Show preview & confirm/redo ── */}
      {workspaceState === 'confirming' && boardGeometry && (
        <>
          <VRPanel
            text="Confirm Workspace"
            subText={`Area: ${(boardGeometry.width * boardGeometry.depth).toFixed(2)}m²  ·  ${boardGeometry.width.toFixed(2)}m × ${boardGeometry.depth.toFixed(2)}m`}
            color="#22d3ee"
            position={[0, 1.5, -1.2]}
            width={2.0}
            height={0.5}
          />
          {/* Preview: semi-transparent board */}
          <mesh
            position={[boardGeometry.center.x, boardGeometry.center.y, boardGeometry.center.z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[boardGeometry.width, boardGeometry.depth]} />
            <meshBasicMaterial color="#E8572A" transparent opacity={0.25} side={THREE.DoubleSide} />
          </mesh>
          {/* Confirm / Redo buttons */}
          <VRButton3D
            label="✓  CONFIRM"
            position={[-0.25, 1.1, -1.2]}
            onClick={handleConfirm}
            color="#166534"
            width={0.5}
          />
          <VRButton3D
            label="✕  REDO"
            position={[0.35, 1.1, -1.2]}
            onClick={handleReset}
            color="#991b1b"
            width={0.4}
          />
        </>
      )}

      {/* ── STATE: complete — Wooden board + flat harness ── */}
      {workspaceState === 'complete' && boardGeometry && (
        <>
          {/* Wooden board */}
          <WoodenBoard
            corners={corners}
            boardCenter={boardGeometry.center}
            boardWidth={boardGeometry.width}
            boardDepth={boardGeometry.depth}
          />

          {/* Flat harness model on the board */}
          <FlatHarnessModel
            url={glbUrl}
            boardCenter={boardGeometry.center}
            boardWidth={boardGeometry.width}
            boardDepth={boardGeometry.depth}
            boardRotationY={boardGeometry.rotY}
            selectedMeshName={selectedComponent?.name ?? null}
            onSelect={setSelectedComponent}
          />

          {/* ── Component Info Panel (right side popup) ── */}
          {selectedComponent && (
            <group position={[
              boardGeometry.center.x + boardGeometry.width / 2 + 0.15,
              boardGeometry.center.y + 0.1,
              boardGeometry.center.z,
            ]}>
              {/* Background */}
              <mesh>
                <planeGeometry args={[0.7, 0.6]} />
                <meshBasicMaterial color="#0a0f1a" transparent opacity={0.94} side={THREE.DoubleSide} />
              </mesh>
              {/* Border glow */}
              <mesh position={[0, 0, -0.001]}>
                <planeGeometry args={[0.74, 0.64]} />
                <meshBasicMaterial color="#E8572A" transparent opacity={0.3} side={THREE.DoubleSide} />
              </mesh>
              {/* Type badge */}
              <Text
                position={[0, 0.22, 0.005]}
                fontSize={0.03}
                color="#E8572A"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
              >
                {selectedComponent.type.toUpperCase()}
              </Text>
              {/* Label */}
              <Text
                position={[0, 0.14, 0.005]}
                fontSize={0.055}
                color="#F0EAD9"
                anchorX="center"
                anchorY="middle"
                fontWeight="bold"
                maxWidth={0.6}
              >
                {selectedComponent.label}
              </Text>
              {/* Details */}
              {Object.entries(selectedComponent.details).map(([key, val], i) => (
                <Text
                  key={key}
                  position={[0, 0.04 - i * 0.065, 0.005]}
                  fontSize={0.035}
                  color="#8A7F70"
                  anchorX="center"
                  anchorY="middle"
                  maxWidth={0.6}
                >
                  {`${key}: ${val}`}
                </Text>
              ))}
              {/* Dismiss button */}
              <VRButton3D
                label="✕ CLOSE"
                position={[0, -0.24, 0.005]}
                onClick={() => setSelectedComponent(null)}
                color="#6b7280"
                width={0.3}
                height={0.08}
              />
            </group>
          )}

          {/* Status panel */}
          <VRPanel
            text="Workspace Active"
            subText={`${glbStats?.connectorCount ?? 0} connectors · ${glbStats?.wireCount ?? 0} wires — Walk around to inspect`}
            color="#22c55e"
            position={[
              boardGeometry.center.x,
              boardGeometry.center.y + 0.6,
              boardGeometry.center.z,
            ]}
            width={1.6}
            height={0.35}
          />

          {/* Reset button (always visible) */}
          <VRButton3D
            label="⟳  RESET WORKSPACE"
            position={[
              boardGeometry.center.x,
              boardGeometry.center.y + 0.4,
              boardGeometry.center.z,
            ]}
            onClick={handleReset}
            color="#E8572A"
            width={0.65}
          />
        </>
      )}

      {/* ── Error panel ── */}
      {error && (
        <VRPanel
          text={`⚠ ${error}`}
          color="#ef4444"
          position={[0, 0.8, -1.0]}
          width={2.0}
          height={0.2}
        />
      )}
    </>
  );
}

/** Compute area of a quad from 4 points (Shoelace formula in 3D, projected to XZ) */
function computeQuadArea(points: THREE.Vector3[]): number {
  if (points.length < 4) return 0;
  // Shoelace formula on XZ plane
  let area = 0;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    area += points[i].x * points[j].z;
    area -= points[j].x * points[i].z;
  }
  return Math.abs(area) / 2;
}

// ══════════════════════════════════════════════════
//  Main VR Viewer Component
// ══════════════════════════════════════════════════
export const VRViewer: React.FC = () => {
  const {
    showAR, toggleAR, netlistRows, data,
    glbBlobUrl, setGlbBlobUrl,
    glbBlob, setGlbBlob,
    glbStats, setGlbStats,
    isGeneratingGLB, setIsGeneratingGLB,
  } = useStore();

  const [xrSupported, setXrSupported] = useState<'checking' | 'supported' | 'none'>('checking');
  const [isSecure, setIsSecure] = useState(true);

  // ── Check WebXR support (unified — MR needs immersive-ar) ──
  useEffect(() => {
    const checkXR = async () => {
      if (!navigator.xr) {
        setXrSupported('none');
        return;
      }

      const isHttps = window.location.protocol === 'https:' || window.location.hostname === 'localhost';
      setIsSecure(isHttps);

      try {
        const vrOk = await navigator.xr.isSessionSupported('immersive-vr');
        const arOk = await navigator.xr.isSessionSupported('immersive-ar');

        if (vrOk || arOk) {
          setXrSupported('supported');
        } else {
          setXrSupported('none');
        }
      } catch {
        setXrSupported('none');
      }
    };

    checkXR();
  }, []);

  // ── Auto-generate GLB ──
  const handleGenerate = useCallback(async () => {
    if (isGeneratingGLB) return;
    setIsGeneratingGLB(true);

    if (glbBlobUrl) URL.revokeObjectURL(glbBlobUrl);

    try {
      const result = await generateHarnessGLB(data, netlistRows);
      setGlbBlobUrl(result.blobUrl);
      setGlbBlob(result.blob);
      setGlbStats(result.stats);
    } catch (err) {
      console.error('[VRViewer] GLB generation failed:', err);
    } finally {
      setIsGeneratingGLB(false);
    }
  }, [data, netlistRows, isGeneratingGLB, glbBlobUrl]);

  // Auto-generate when viewer opens
  useEffect(() => {
    if (showAR && !glbBlobUrl && !isGeneratingGLB) {
      handleGenerate();
    }
  }, [showAR]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (glbBlobUrl) URL.revokeObjectURL(glbBlobUrl);
    };
  }, []);

  // Enter MR: try AR first (passthrough), fall back to VR
  const handleEnterMR = useCallback(async () => {
    try {
      await xrStore.enterAR();
    } catch {
      // Some devices only support VR but not AR. Fall back.
      try {
        await xrStore.enterVR();
      } catch (err2) {
        console.error('[VRViewer] Failed to enter XR:', err2);
      }
    }
  }, []);

  if (!showAR) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-[100] bg-[#050810] flex flex-col"
      >
        {/* ══════════════════════════════════════════ */}
        {/*  HEADER                                    */}
        {/* ══════════════════════════════════════════ */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-[#0a0f1a]/90 backdrop-blur-xl shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center border border-orange-500/20 shadow-[0_0_20px_rgba(232,87,42,0.15)]">
              <Glasses size={18} className="text-orange-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Mixed Reality Workspace
                {xrSupported === 'supported' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-mono uppercase tracking-wider">
                    XR Ready
                  </span>
                )}
              </h2>
              <p className="text-[10px] text-orange-400/50 tracking-[0.25em] uppercase font-mono">
                Passthrough AR • Controller Workspace • Quest Compatible
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* ── Enter Mixed Reality Button (unified) ── */}
            {glbBlobUrl && (
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(232,87,42,0.4)' }}
                whileTap={{ scale: 0.95 }}
                onClick={handleEnterMR}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-600/20 to-amber-600/20 border border-orange-500/30 text-orange-300 text-xs font-bold tracking-[0.15em] uppercase hover:from-orange-600/30 hover:to-amber-600/30 transition-all font-mono shadow-[0_0_20px_rgba(232,87,42,0.15)]"
              >
                <Glasses size={16} />
                Enter Mixed Reality
              </motion.button>
            )}

            {/* ── Regenerate ── */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleGenerate}
              disabled={isGeneratingGLB}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-gray-400 text-xs font-medium hover:bg-white/[0.08] hover:text-white transition-all disabled:opacity-40"
            >
              <RotateCcw size={14} className={isGeneratingGLB ? 'animate-spin' : ''} />
            </motion.button>

            {/* ── Download GLB ── */}
            {glbBlob && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => downloadGLB(glbBlob, `harness_mr_${Date.now()}.glb`)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 text-emerald-400 text-xs font-medium hover:bg-emerald-500/10 transition-all"
              >
                <Download size={14} />
                <span className="hidden sm:inline font-mono">
                  .glb ({glbStats?.fileSizeKB}KB)
                </span>
              </motion.button>
            )}

            {/* ── Close ── */}
            <button
              onClick={toggleAR}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-all border border-transparent hover:border-red-500/20"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════ */}
        {/*  STATUS BAR                                */}
        {/* ══════════════════════════════════════════ */}
        <div className="flex items-center gap-4 px-5 py-2 border-b border-white/5 bg-[#0a0f1a]/60 text-[10px] font-mono tracking-wider uppercase shrink-0">
          <div className={`flex items-center gap-1.5 ${isSecure ? 'text-emerald-400' : 'text-amber-400'}`}>
            {isSecure ? <Shield size={11} /> : <AlertTriangle size={11} />}
            <span>{isSecure ? 'Secure Context' : 'HTTP — XR Blocked'}</span>
          </div>

          <div className="w-px h-3 bg-white/10" />

          <div className={`flex items-center gap-1.5 ${xrSupported === 'supported' ? 'text-orange-400' : 'text-gray-600'}`}>
            <Globe size={11} />
            <span>
              {xrSupported === 'checking' && 'Detecting WebXR...'}
              {xrSupported === 'supported' && 'Mixed Reality Available'}
              {xrSupported === 'none' && 'WebXR Not Available (open on Quest)'}
            </span>
          </div>

          <div className="w-px h-3 bg-white/10" />

          <div className={`flex items-center gap-1.5 ${glbBlobUrl ? 'text-emerald-400' : 'text-gray-600'}`}>
            <BoxIcon size={11} />
            <span>{glbBlobUrl ? 'Model Ready' : isGeneratingGLB ? 'Generating...' : 'No Model'}</span>
          </div>

          {glbStats && (
            <>
              <div className="w-px h-3 bg-white/10" />
              <span className="text-gray-500">
                {glbStats.connectorCount} conn · {glbStats.wireCount} wires · {glbStats.fileSizeKB}KB
              </span>
            </>
          )}
        </div>

        {/* ══════════════════════════════════════════ */}
        {/*  3D CANVAS (WebXR Scene)                   */}
        {/* ══════════════════════════════════════════ */}
        <div className="flex-1 relative">
          {/* Generating Overlay */}
          {isGeneratingGLB && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050810]/95">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                className="w-20 h-20 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-6"
              >
                <BoxIcon size={32} className="text-orange-400" />
              </motion.div>
              <p className="text-white font-bold text-sm tracking-wide mb-2">
                Building 3D Harness Model...
              </p>
              <p className="text-gray-500 text-[10px] tracking-[0.3em] uppercase font-mono">
                {netlistRows.length} wires • {data.connectors.length} connectors
              </p>
            </div>
          )}

          {/* ── The Canvas ── */}
          {glbBlobUrl && !isGeneratingGLB && (
            <Canvas
              style={{ width: '100%', height: '100%', background: 'transparent' }}
              camera={{ position: [0, 2, 5], fov: 60 }}
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: true,
              }}
            >
              <XR store={xrStore}>
                {/* ── Lighting for MR scene ── */}
                <ambientLight intensity={0.6} />
                <directionalLight position={[5, 8, 5]} intensity={1.0} />
                <pointLight position={[-3, 4, -3]} intensity={0.3} color="#E8572A" />

                {/* ── MR workspace scene (the ONLY 3D content) ── */}
                <MRWorkspaceScene glbUrl={glbBlobUrl} glbStats={glbStats} />
              </XR>
            </Canvas>
          )}

          {/* Ready State — headset prompt */}
          {glbBlobUrl && !isGeneratingGLB && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-orange-500/10 to-amber-500/10 border border-orange-500/10 flex items-center justify-center mb-6">
                <Glasses size={48} className="text-orange-400/70" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 tracking-wide">
                Model Ready — Put on Headset
              </h3>
              <p className="text-gray-400 max-w-md text-sm leading-relaxed text-center">
                Click <span className="text-orange-400 font-semibold">Enter Mixed Reality</span> above,
                then put on your Quest headset. You'll see the real world through passthrough
                and select a workspace on any flat surface.
              </p>
              {glbStats && (
                <p className="text-gray-600 text-[10px] mt-4 tracking-[0.3em] uppercase font-mono">
                  {glbStats.connectorCount} connectors • {glbStats.wireCount} wires • {glbStats.fileSizeKB}KB
                </p>
              )}
            </div>
          )}

          {/* No Model State */}
          {!glbBlobUrl && !isGeneratingGLB && (
            <div className="flex-1 flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-orange-500/5 to-amber-500/5 border border-white/5 flex items-center justify-center mb-6">
                <Glasses size={40} className="text-orange-400/60" />
              </div>

              <h3 className="text-lg font-bold text-white mb-2 tracking-wide">
                Generate Model for Mixed Reality
              </h3>
              <p className="text-gray-400 max-w-md text-sm mb-8 leading-relaxed">
                Create a 3D wire harness model, then enter Mixed Reality to place it
                on your workspace using controller selection.
              </p>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleGenerate}
                className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-orange-500/10 to-amber-500/10 border border-orange-500/25 rounded-xl text-orange-400 text-sm font-bold tracking-[0.15em] uppercase hover:from-orange-500/15 hover:to-amber-500/15 transition-all font-mono shadow-[0_0_30px_rgba(232,87,42,0.1)]"
              >
                <Zap size={18} />
                Generate 3D Model
              </motion.button>
            </div>
          )}

          {/* ── HTTPS warning ── */}
          {!isSecure && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-4 left-4 right-4 z-10"
            >
              <div className="bg-amber-500/[0.06] border border-amber-500/20 rounded-xl p-4 backdrop-blur-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-amber-300 text-sm font-semibold mb-1">HTTPS Required for WebXR</p>
                    <p className="text-amber-200/60 text-xs leading-relaxed">
                      Run <code className="px-1.5 py-0.5 bg-white/5 rounded text-amber-300 font-mono text-[11px]">npx ngrok http {window.location.port || '5173'}</code> then open the https:// URL on Quest.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── Quest guide ── */}
          {xrSupported === 'none' && isSecure && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-4 left-4 right-4 z-10"
            >
              <div className="bg-orange-500/[0.06] border border-orange-500/20 rounded-xl p-4 backdrop-blur-lg">
                <div className="flex items-start gap-3">
                  <Info size={18} className="text-orange-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-orange-300 text-sm font-semibold mb-1">Open on Meta Quest to Enter MR</p>
                    <p className="text-orange-200/60 text-xs leading-relaxed">
                      This page is WebXR-ready. Open it in Meta Quest Browser to activate the "Enter Mixed Reality" button. Use controllers to select your workspace area.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
