// ===================================================================
// ARViewer.tsx — WebXR AR viewer with AUTO-GENERATED 3D models
//
// When opened, automatically generates a .glb model from the
// current netlist data using Three.js procedural generation.
// Supports: model-viewer WebXR, Scene Viewer, Quick Look fallback.
// ===================================================================
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Smartphone, Download, RotateCcw, Info, Loader2,
  Sparkles, CheckCircle2, Box as BoxIcon, Zap,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { generateHarnessGLB, downloadGLB } from '../../utils/glbGenerator';

// Import model-viewer web component
import '@google/model-viewer';

export const ARViewer: React.FC = () => {
  const {
    showAR, toggleAR, netlistRows, data,
    glbBlobUrl, setGlbBlobUrl,
    glbBlob, setGlbBlob,
    glbStats, setGlbStats,
    isGeneratingGLB, setIsGeneratingGLB,
  } = useStore();
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const modelViewerRef = useRef<HTMLElement>(null);

  // ── Auto-generate GLB when AR viewer opens (or data changes) ──
  const handleGenerate = useCallback(async () => {
    if (isGeneratingGLB) return;

    setIsGeneratingGLB(true);
    setIsModelLoaded(false);

    // Revoke old blob URL to prevent memory leaks
    if (glbBlobUrl) {
      URL.revokeObjectURL(glbBlobUrl);
    }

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

  // Auto-generate when AR opens and no model exists
  useEffect(() => {
    if (showAR && !glbBlobUrl && !isGeneratingGLB) {
      handleGenerate();
    }
  }, [showAR]);

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      if (glbBlobUrl) {
        URL.revokeObjectURL(glbBlobUrl);
      }
    };
  }, []);

  if (!showAR) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-[100] bg-dark-900/95 backdrop-blur-lg flex flex-col"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-cyan-500/10 rounded-lg flex items-center justify-center">
              <Smartphone size={16} className="text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white tracking-wide">
                AR Visualization
              </h2>
              <p className="text-[10px] text-cyan-400/70 tracking-[0.2em] uppercase font-mono">
                Auto-Generated 3D Model • WebXR Ready
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Regenerate button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleGenerate}
              disabled={isGeneratingGLB}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium hover:bg-cyan-500/15 transition-all disabled:opacity-50"
            >
              <RotateCcw size={14} className={isGeneratingGLB ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Regenerate</span>
            </motion.button>

            {/* Download GLB button */}
            {glbBlob && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => downloadGLB(glbBlob, `harness_${Date.now()}.glb`)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium hover:bg-emerald-500/15 transition-all"
              >
                <Download size={14} />
                <span className="hidden sm:inline">
                  GLB ({glbStats?.fileSizeKB}KB)
                </span>
              </motion.button>
            )}

            {/* Close button */}
            <button
              onClick={toggleAR}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ── AR Content ── */}
        <div className="flex-1 relative">
          {/* State: Generating */}
          {isGeneratingGLB && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-dark-900/90">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mb-6"
              >
                <BoxIcon size={28} className="text-cyan-400" />
              </motion.div>
              <p className="text-white font-semibold text-sm tracking-wide mb-2">
                Generating 3D Model...
              </p>
              <p className="text-gray-500 text-[10px] tracking-[0.3em] uppercase">
                Building {netlistRows.length} wires • {data.connectors.length} connectors
              </p>
            </div>
          )}

          {/* State: Model Ready — show in model-viewer */}
          {glbBlobUrl && !isGeneratingGLB && (
            <>
              <model-viewer
                ref={modelViewerRef}
                src={glbBlobUrl}
                ar
                ar-modes="webxr scene-viewer quick-look"
                ar-scale="auto"
                ar-placement="floor"
                camera-controls
                touch-action="pan-y"
                environment-image="neutral"
                shadow-intensity="1.2"
                shadow-softness="0.8"
                auto-rotate
                auto-rotate-delay="1000"
                rotation-per-second="20deg"
                loading="eager"
                reveal="auto"
                camera-orbit="45deg 55deg 2m"
                alt="Auto-Generated Wire Harness 3D Model"
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#0a0a0a',
                  // @ts-ignore -- CSS custom property
                  '--poster-color': 'transparent',
                }}
              >
                {/* Custom AR Button */}
                <button
                  slot="ar-button"
                  className="absolute bottom-8 left-1/2 -translate-x-1/2 px-8 py-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-cyan-400 text-sm font-medium tracking-[0.2em] uppercase hover:bg-cyan-500/20 hover:shadow-[0_0_30px_rgba(6,182,212,0.3)] transition-all font-mono"
                >
                  <Smartphone size={16} className="inline mr-2" />
                  View in AR
                </button>
              </model-viewer>

              {/* Stats overlay (bottom-left) */}
              {glbStats && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="absolute bottom-6 left-6 z-10"
                >
                  <div className="glass-panel rounded-xl p-4 flex items-center gap-4 text-[10px] font-mono">
                    <div className="flex items-center gap-1.5 text-cyan-400">
                      <CheckCircle2 size={12} />
                      <span>Auto-Generated</span>
                    </div>
                    <div className="w-px h-4 bg-white/10" />
                    <span className="text-gray-500">
                      {glbStats.connectorCount} connectors
                    </span>
                    <span className="text-gray-500">
                      {glbStats.wireCount} wires
                    </span>
                    <span className="text-gray-500">
                      {glbStats.fileSizeKB}KB
                    </span>
                    <span className="text-gray-500">
                      {glbStats.generationTimeMs}ms
                    </span>
                  </div>
                </motion.div>
              )}
            </>
          )}

          {/* State: No data yet & not generating */}
          {!glbBlobUrl && !isGeneratingGLB && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-cyan-500/5 border border-cyan-500/10 flex items-center justify-center mb-6">
                <Sparkles size={32} className="text-cyan-400/60" />
              </div>

              <h3 className="text-lg font-semibold text-white mb-2 tracking-wide">
                Generate 3D Harness Model
              </h3>
              <p className="text-gray-400 max-w-md text-sm mb-8 leading-relaxed">
                Automatically create a 3D .GLB model from your netlist data.
                The model will be viewable in AR on mobile devices.
              </p>

              {/* Stats preview */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="glass-panel rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-neon-amber font-mono">{netlistRows.length}</p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Wires</p>
                </div>
                <div className="glass-panel rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-neon-green font-mono">
                    {new Set([...netlistRows.map(r => r.From_Ref), ...netlistRows.map(r => r.To_Ref)].filter(Boolean)).size}
                  </p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Connectors</p>
                </div>
                <div className="glass-panel rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-cyan-400 font-mono">
                    {netlistRows.filter(r => r.Splice_Ref).length}
                  </p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Splices</p>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleGenerate}
                className="flex items-center gap-3 px-8 py-4 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-400 text-sm font-semibold tracking-[0.15em] uppercase hover:bg-cyan-500/15 hover:shadow-[0_0_30px_rgba(6,182,212,0.2)] transition-all font-mono"
              >
                <Zap size={18} />
                Generate 3D Model
              </motion.button>

              <div className="flex items-start gap-2 text-xs text-gray-500 max-w-md mt-6">
                <Info size={14} className="shrink-0 mt-0.5 text-cyan-400/50" />
                <p>
                  The model is generated entirely in your browser using Three.js.
                  No server required. You can download the .glb file for use in Blender, Unity, or any AR viewer.
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
