// ===================================================================
// UploadZone.tsx — Enhanced drag-and-drop upload with pipeline integration
// Supports real backend pipeline OR demo mode with mock data
// Shows ProcessingStatus during pipeline execution
// ===================================================================
import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileDown, AlertCircle, Check, Sparkles, FileImage, FilePlus2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { ProcessingStatus } from '../panels/ProcessingStatus';
import { mockNetlistData, mockHarnessData } from '../../mockData';
import type { ProcessingPhase, DiagramResponse } from '../../mockData';

// ⚠️ PLACEHOLDER: Replace with your backend URL
const API_BASE_URL = 'http://localhost:8000';

export const UploadZone: React.FC = () => {
  const {
    setAppState, setData, setNetlistRows, setJobId,
    setProcessingPhase, setProcessingTimeMs, processingPhase,
    setError,
  } = useStore();

  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isProcessing = processingPhase !== 'idle' && processingPhase !== 'error' && processingPhase !== 'complete';

  // ── Simulate Pipeline Phases (demo mode) ──
  const simulatePipeline = useCallback(async () => {
    const phases: ProcessingPhase[] = ['uploading', 'phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'complete'];
    const delays = [400, 800, 1200, 1000, 1500, 600, 0];

    for (let i = 0; i < phases.length; i++) {
      setProcessingPhase(phases[i]);
      if (delays[i] > 0) {
        await new Promise(r => setTimeout(r, delays[i]));
      }
    }

    // Load mock data
    setNetlistRows(mockNetlistData);
    setData(mockHarnessData);
    setJobId('demo_' + Date.now());
    setProcessingTimeMs(5500);
    setAppState('dashboard');
  }, [setProcessingPhase, setNetlistRows, setData, setJobId, setProcessingTimeMs, setAppState]);

  // ── Real Pipeline Upload ──
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/tiff', 'image/bmp'];
    if (!validTypes.includes(file.type)) {
      setLocalError(`Invalid file type: ${file.type}. Accepted: PDF, PNG, JPEG, TIFF, BMP`);
      return;
    }

    // Validate file size (50MB max)
    if (file.size > 50 * 1024 * 1024) {
      setLocalError(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum: 50MB`);
      return;
    }

    setLocalError(null);
    setUploadedFile(file);
    setProcessingPhase('uploading');

    try {
      // Try real backend first
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE_URL}/api/v1/process-diagram`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data: DiagramResponse = await response.json();

      // Update store with real data
      setProcessingPhase('complete');
      setNetlistRows(data.netlist);
      setData({
        connectors: data.connectors,
        wires: data.wires,
        diff_state: data.diff_state,
        risk_score: data.risk_score,
      });
      setJobId(data.job_id);
      setProcessingTimeMs(data.processing_time_ms);

      // Transition to dashboard after brief delay
      setTimeout(() => setAppState('dashboard'), 500);

    } catch (err) {
      console.warn('Backend unavailable, falling back to demo mode:', err);
      // Fallback: Run demo pipeline simulation
      await simulatePipeline();
    }
  }, [setProcessingPhase, setNetlistRows, setData, setJobId, setProcessingTimeMs, setAppState, simulatePipeline, setError]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  }, [handleFileUpload]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-8 bg-[#050505] relative overflow-hidden font-mono">
      {/* ── Animated Background Grid ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(#00f0ff 1px, transparent 1px), linear-gradient(90deg, #00f0ff 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Radial glow */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_rgba(0,240,255,0.04)_0%,_transparent_70%)]" />

      <AnimatePresence mode="wait">
        {/* ── Processing State ── */}
        {isProcessing ? (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="z-10 flex flex-col items-center w-full max-w-3xl"
          >
            {/* File info */}
            <div className="flex items-center gap-3 mb-10 px-5 py-3 rounded-lg bg-white/[0.03] border border-white/10">
              <FileImage size={18} className="text-cyan-400" />
              <span className="text-sm text-gray-300 font-medium">
                {uploadedFile?.name || 'diagram.pdf'}
              </span>
              <span className="text-[10px] text-gray-600">
                ({((uploadedFile?.size || 0) / 1024).toFixed(0)} KB)
              </span>
            </div>

            {/* Processing Status indicator */}
            <ProcessingStatus phase={processingPhase} />

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-10 text-[10px] text-gray-600 tracking-[0.3em] uppercase"
            >
              AI Pipeline Executing • Do not close this window
            </motion.p>
          </motion.div>
        ) : (
          <motion.div
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="z-10 w-full flex flex-col items-center"
          >
            {/* ── Header ── */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-10"
            >
              <h2 className="text-3xl text-white font-bold tracking-[0.3em] uppercase mb-3">
                Initialize Sequence
              </h2>
              <p className="text-[#00f0ff]/50 tracking-[0.3em] text-[10px]">
                AWAITING BLUEPRINT INGESTION FOR DIGITAL TWIN GENERATION
              </p>
            </motion.div>

            {/* ── Drop Zone ── */}
            <motion.div
              onDragOver={onDragOver}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              whileHover={{ borderColor: 'rgba(0, 240, 255, 0.5)' }}
              className={`w-full max-w-4xl h-72 rounded-lg border-[1px] border-dashed flex items-center justify-center transition-all cursor-pointer relative overflow-hidden ${
                isDragging
                  ? 'border-[#00f0ff] bg-[#00f0ff]/[0.03] shadow-[0_0_40px_rgba(0,240,255,0.08)]'
                  : 'border-white/15 bg-white/[0.02] hover:bg-white/[0.03]'
              }`}
            >
              {/* Corner accents */}
              <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[#00f0ff]/30" />
              <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-[#00f0ff]/30" />
              <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-[#00f0ff]/30" />
              <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[#00f0ff]/30" />

              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.tiff,.bmp"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />

              <div className="flex flex-col items-center gap-5">
                <motion.div
                  animate={isDragging ? { scale: 1.1, y: -5 } : { scale: 1, y: 0 }}
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                    isDragging ? 'bg-[#00f0ff]/10' : 'bg-white/[0.03]'
                  } border border-white/10`}
                >
                  <Upload size={28} className={isDragging ? 'text-[#00f0ff]' : 'text-white/30'} />
                </motion.div>

                <div className="text-center">
                  <h3 className="text-base font-bold text-white mb-2 tracking-[0.2em]">
                    DEPLOY 2D HARNESS DRAWING
                  </h3>
                  <p className="text-[10px] text-white/30 tracking-[0.3em]">
                    DRAG & DROP OR CLICK TO BROWSE
                  </p>
                  <p className="text-[9px] text-gray-600 mt-3 tracking-widest">
                    PDF • PNG • JPEG • TIFF • BMP — MAX 50MB
                  </p>
                </div>
              </div>
            </motion.div>

            {/* ── Demo Button ── */}
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              onClick={simulatePipeline}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="mt-8 flex items-center gap-3 px-6 py-3 bg-neon-amber/[0.06] border border-neon-amber/20 rounded-lg text-neon-amber text-xs font-medium tracking-[0.15em] uppercase hover:bg-neon-amber/[0.1] hover:border-neon-amber/30 hover:shadow-[0_0_25px_rgba(245,158,11,0.12)] transition-all"
            >
              <Sparkles size={14} />
              Run Demo with Sample Data
            </motion.button>

            {/* ── Error Display ── */}
            <AnimatePresence>
              {localError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="mt-6 flex items-center gap-2 text-red-400 text-xs tracking-widest bg-red-500/5 px-5 py-3 border border-red-500/15 rounded-lg"
                >
                  <AlertCircle size={14} />
                  {localError}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};