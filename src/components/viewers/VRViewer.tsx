// ===================================================================
// VRViewer.tsx — WebXR VR Scene for Meta Quest (Quest-Safe Build)
//
// Stripped down for actual Quest hardware:
//   - No Environment HDR (too heavy)
//   - No ContactShadows (extra render pass)
//   - No fog (compositing issues)
//   - Minimal particles (Quest GPU budget)
//   - No shadow maps
//   - alpha: false (prevents blank VR screen)
//   - No hand tracking requirement (crashes older Quest)
//   - Direct scene rendering instead of useGLTF blob workaround
// ===================================================================
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Text } from '@react-three/drei';
import { XR, createXRStore } from '@react-three/xr';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Glasses, Smartphone, Download, RotateCcw,
  Shield, AlertTriangle,
  Box as BoxIcon, Zap, Globe, Info,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { generateHarnessGLB, downloadGLB } from '../../utils/glbGenerator';

// ══════════════════════════════════════════════════
//  XR Store — MINIMAL config for Quest compatibility
// ══════════════════════════════════════════════════
const xrStore = createXRStore();

// ══════════════════════════════════════════════════
//  3D Scene Components (Quest-optimized)
// ══════════════════════════════════════════════════

/**
 * Loads a GLB model directly via GLTFLoader instead of useGLTF.
 * useGLTF can break with blob: URLs in WebXR context.
 */
function HarnessModelDirect({ url }: { url: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const [scene, setScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        // Dispose old scene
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
      (err) => console.error('GLB load error:', err)
    );
  }, [url]);

  if (!scene) return null;

  return (
    <group ref={groupRef}>
      <primitive
        object={scene}
        scale={1.5}
        position={[0, 1.2, -2]}
        rotation={[0.2, 0, 0]}
      />
    </group>
  );
}

/** Simple grid floor — uses gridHelper instead of drei Grid (lighter) */
function SimpleFloor() {
  return (
    <group>
      {/* Dark ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#080c15" />
      </mesh>
      {/* Grid lines */}
      <gridHelper
        args={[30, 30, '#1a3a5c', '#0d2040']}
        position={[0, 0, 0]}
      />
    </group>
  );
}

/** Minimal floating info panel — plain meshes, no font loading */
function VRInfoPanel({ stats }: { stats: { connectorCount: number; wireCount: number; fileSizeKB: number } | null }) {
  if (!stats) return null;

  return (
    <group position={[-2, 1.8, -2.5]}>
      {/* Background */}
      <mesh>
        <planeGeometry args={[1.6, 0.8]} />
        <meshBasicMaterial
          color="#0a0f1a"
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Border */}
      <mesh position={[0, 0, -0.001]}>
        <planeGeometry args={[1.65, 0.85]} />
        <meshBasicMaterial
          color="#22d3ee"
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Title */}
      <Text
        position={[0, 0.2, 0.01]}
        fontSize={0.08}
        color="#22d3ee"
        anchorX="center"
        anchorY="middle"
      >
        WIRE HARNESS INTELLIGENCE
      </Text>
      {/* Stats line */}
      <Text
        position={[0, -0.05, 0.01]}
        fontSize={0.06}
        color="#f59e0b"
        anchorX="center"
        anchorY="middle"
      >
        {`${stats.connectorCount} Connectors  ·  ${stats.wireCount} Wires`}
      </Text>
      <Text
        position={[0, -0.22, 0.01]}
        fontSize={0.05}
        color="#6b7280"
        anchorX="center"
        anchorY="middle"
      >
        {`${stats.fileSizeKB}KB  ·  WebXR Active`}
      </Text>
    </group>
  );
}

/** Very lightweight particles — only 40, no per-frame matrix updates */
function LightParticles() {
  const points = useMemo(() => {
    const positions = new Float32Array(40 * 3);
    for (let i = 0; i < 40; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 15;
      positions[i * 3 + 1] = Math.random() * 6 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  const ref = useRef<THREE.Points>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <points ref={ref} geometry={points}>
      <pointsMaterial
        color="#22d3ee"
        size={0.06}
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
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

  const [xrSupported, setXrSupported] = useState<'checking' | 'vr' | 'ar' | 'both' | 'none'>('checking');
  const [isSecure, setIsSecure] = useState(true);

  // ── Check WebXR support ──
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

        if (vrOk && arOk) setXrSupported('both');
        else if (vrOk) setXrSupported('vr');
        else if (arOk) setXrSupported('ar');
        else setXrSupported('none');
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
      console.error('GLB generation failed:', err);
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

  if (!showAR) return null;

  const canVR = xrSupported === 'vr' || xrSupported === 'both';
  const canAR = xrSupported === 'ar' || xrSupported === 'both';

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
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 flex items-center justify-center border border-cyan-500/20 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
              <Glasses size={18} className="text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                Immersive XR Viewer
                {xrSupported !== 'checking' && xrSupported !== 'none' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 font-mono uppercase tracking-wider">
                    WebXR Ready
                  </span>
                )}
              </h2>
              <p className="text-[10px] text-cyan-400/50 tracking-[0.25em] uppercase font-mono">
                Meta Quest Compatible • VR + AR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* ── VR Enter Button ── */}
            {canVR && glbBlobUrl && (
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(139,92,246,0.4)' }}
                whileTap={{ scale: 0.95 }}
                onClick={() => xrStore.enterVR()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600/20 to-indigo-600/20 border border-violet-500/30 text-violet-300 text-xs font-bold tracking-[0.15em] uppercase hover:from-violet-600/30 hover:to-indigo-600/30 transition-all font-mono shadow-[0_0_20px_rgba(139,92,246,0.15)]"
              >
                <Glasses size={16} />
                Enter VR
              </motion.button>
            )}

            {/* ── AR Enter Button ── */}
            {canAR && glbBlobUrl && (
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(6,182,212,0.4)' }}
                whileTap={{ scale: 0.95 }}
                onClick={() => xrStore.enterAR()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600/20 to-teal-600/20 border border-cyan-500/30 text-cyan-300 text-xs font-bold tracking-[0.15em] uppercase hover:from-cyan-600/30 hover:to-teal-600/30 transition-all font-mono shadow-[0_0_20px_rgba(6,182,212,0.15)]"
              >
                <Smartphone size={16} />
                Enter AR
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
                onClick={() => downloadGLB(glbBlob, `harness_vr_${Date.now()}.glb`)}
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
            <span>{isSecure ? 'Secure Context' : 'HTTP — VR Blocked'}</span>
          </div>

          <div className="w-px h-3 bg-white/10" />

          <div className={`flex items-center gap-1.5 ${xrSupported !== 'none' ? 'text-cyan-400' : 'text-gray-600'}`}>
            <Globe size={11} />
            <span>
              {xrSupported === 'checking' && 'Detecting WebXR...'}
              {xrSupported === 'both' && 'VR + AR Available'}
              {xrSupported === 'vr' && 'VR Available'}
              {xrSupported === 'ar' && 'AR Available'}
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
                className="w-20 h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6"
              >
                <BoxIcon size={32} className="text-cyan-400" />
              </motion.div>
              <p className="text-white font-bold text-sm tracking-wide mb-2">
                Building 3D Harness Model...
              </p>
              <p className="text-gray-500 text-[10px] tracking-[0.3em] uppercase font-mono">
                {netlistRows.length} wires • {data.connectors.length} connectors
              </p>
            </div>
          )}

          {/* ── The Canvas — Quest-safe WebXR scene ── */}
          {glbBlobUrl && !isGeneratingGLB && (
            <Canvas
              style={{ width: '100%', height: '100%', background: '#050810' }}
              camera={{ position: [0, 2, 5], fov: 60 }}
              gl={{
                antialias: true,
                alpha: false,            // CRITICAL: alpha:true causes blank VR
                powerPreference: 'high-performance',
                preserveDrawingBuffer: true,
              }}
            >
              <XR store={xrStore}>
                {/* ── Lighting (simple, no shadows) ── */}
                <ambientLight intensity={0.6} />
                <directionalLight position={[5, 8, 5]} intensity={1.0} />
                <pointLight position={[-3, 4, -3]} intensity={0.3} color="#22d3ee" />

                {/* ── The 3D harness model ── */}
                <HarnessModelDirect url={glbBlobUrl} />

                {/* ── Floor ── */}
                <SimpleFloor />

                {/* ── Light particles (only 40, rotation only) ── */}
                <LightParticles />

                {/* ── VR Stats HUD ── */}
                <VRInfoPanel stats={glbStats} />

                {/* ── Desktop orbit controls (auto-disabled in XR) ── */}
                <OrbitControls
                  enableDamping
                  dampingFactor={0.05}
                  minDistance={1}
                  maxDistance={20}
                />
              </XR>
            </Canvas>
          )}

          {/* No Model State */}
          {!glbBlobUrl && !isGeneratingGLB && (
            <div className="flex-1 flex flex-col items-center justify-center h-full p-8 text-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500/5 to-violet-500/5 border border-white/5 flex items-center justify-center mb-6">
                <Glasses size={40} className="text-cyan-400/60" />
              </div>

              <h3 className="text-lg font-bold text-white mb-2 tracking-wide">
                Generate Model for VR
              </h3>
              <p className="text-gray-400 max-w-md text-sm mb-8 leading-relaxed">
                Create a 3D wire harness model, then enter VR to walk around it
                inside your Meta Quest headset.
              </p>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleGenerate}
                className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-cyan-500/10 to-violet-500/10 border border-cyan-500/25 rounded-xl text-cyan-400 text-sm font-bold tracking-[0.15em] uppercase hover:from-cyan-500/15 hover:to-violet-500/15 transition-all font-mono shadow-[0_0_30px_rgba(6,182,212,0.1)]"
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
              <div className="bg-indigo-500/[0.06] border border-indigo-500/20 rounded-xl p-4 backdrop-blur-lg">
                <div className="flex items-start gap-3">
                  <Info size={18} className="text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-indigo-300 text-sm font-semibold mb-1">Open on Meta Quest to Enter VR</p>
                    <p className="text-indigo-200/60 text-xs leading-relaxed">
                      This page is WebXR-ready. Open it in Meta Quest Browser to activate the "Enter VR" button.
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
