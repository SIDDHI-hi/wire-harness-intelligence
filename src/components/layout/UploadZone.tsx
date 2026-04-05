// ===================================================================
// UploadZone.tsx — Enhanced drag-and-drop upload with pipeline integration
// Includes AETHER terminal loading sequence
// ===================================================================
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, AlertCircle, Timer, TerminalSquare, Sparkles } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { mockNetlistData, mockHarnessData } from '../../mockData';

export const UploadZone: React.FC = () => {
  const {
    setAppState, setData, setNetlistRows, setJobId,
    setProcessingPhase, setProcessingTimeMs
  } = useStore();

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Real-time tracking states
  const [elapsedTime, setElapsedTime] = useState("0.00");
  const [logs, setLogs] = useState<string[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const logTimeoutsRef = useRef<number[]>([]);

  // Cleanup timers if component unmounts
  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const clearAllTimers = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    logTimeoutsRef.current.forEach(clearTimeout);
    logTimeoutsRef.current = [];
  };

  const addLog = (message: string, delay: number) => {
    const timeoutId = window.setTimeout(() => {
      setLogs((prev) => [...prev, message]);
    }, delay);
    logTimeoutsRef.current.push(timeoutId);
  };

  // ── Simulate Pipeline Phases (demo mode) ──
  const simulatePipeline = useCallback(async () => {
    setIsProcessing(true);
    setError(null);
    setLogs(["[SYSTEM] Run Demo Mode..."]);
    setElapsedTime("0.00");
    clearAllTimers();

    const startTime = Date.now();
    timerIntervalRef.current = window.setInterval(() => {
      setElapsedTime(((Date.now() - startTime) / 1000).toFixed(2));
    }, 50);

    addLog("[AETHER AI] Booting Demo Sequence...", 400);
    addLog("[AETHER AI] Analyzing spatial component coordinates...", 1500);
    addLog("[SUCCESS] Netlist compiled! Redirecting...", 3000);

    await new Promise(r => setTimeout(r, 3500));
    
    clearAllTimers();
    setNetlistRows(mockNetlistData);
    setData(mockHarnessData);
    setJobId('demo_' + Date.now());
    setProcessingTimeMs(3500);
    setAppState('dashboard');
  }, [setNetlistRows, setData, setJobId, setProcessingTimeMs, setAppState]);

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;
    
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf', 'image/svg+xml', 'image/bmp', 'image/tiff'];
    if (!validTypes.includes(file.type)) {
      setError("INVALID FORMAT: Please upload a JPG, PNG, PDF, or SVG file.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum: 50MB`);
      return;
    }

    // Reset UI for new upload
    setError(null);
    setIsProcessing(true);
    setLogs(["[SYSTEM] Initializing extraction sequence..."]);
    setElapsedTime("0.00");
    clearAllTimers();

    // Start Live Stopwatch (Updates every 50ms for a smooth counter)
    const startTime = Date.now();
    timerIntervalRef.current = window.setInterval(() => {
      setElapsedTime(((Date.now() - startTime) / 1000).toFixed(2));
    }, 50);

    try {
      addLog(`[INGEST] Uploaded ${file.name} (${(file.size / 1024).toFixed(1)} KB)`, 200);
      addLog("[OPENCV] Normalizing document format...", 800);
      addLog("[OPENCV] Applying Gaussian blur & Adaptive Thresholding...", 1800);
      addLog("[OPENCV] Binarization complete. Extracting topological map...", 3000);
      addLog("[AETHER AI] Booting Gemini Vision-Language model...", 4200);
      addLog("[AETHER AI] Analyzing spatial component coordinates...", 5500);
      addLog("[AETHER AI] Tracing electrical wire paths...", 7000);
      addLog("[SYSTEM] Parsing final neural confidence scores...", 8500);

      const formData = new FormData();
      formData.append('file', file);

      // Try hitting FastAPI backend
      const uploadRes = await fetch("http://localhost:8000/api/extract", {
        method: "POST",
        body: formData,
      });
      
      if (!uploadRes.ok) {
        const errorData = await uploadRes.json().catch(() => null);
        throw new Error(errorData?.detail || "Vision analysis failed");
      }

      const result = await uploadRes.json();
      if (result.error) throw new Error(result.error);

      clearAllTimers();
      setLogs((prev) => [...prev, "[SUCCESS] Netlist successfully compiled! Redirecting..."]);
      
      setTimeout(() => {
        setData(result);
        if (result.wires || result.connections) {
           setNetlistRows(result.wires || result.connections || []);
        }
        setAppState('dashboard');
      }, 800);

    } catch (err: any) {
      console.warn("Backend error:", err);
      clearAllTimers();
      setLogs((prev) => [...prev, `[FATAL ERROR] Process terminated.`]);
      // If endpoint doesn't exist, simulated demo?
      if (err.message === "Failed to fetch") {
        setError("NEURAL LINK FAILURE: Ensure Python backend is running on port 8000. Fallback to Demo mode?");
      } else {
        setError(`PROCESSING ERROR: ${err.message}`);
      }
      setIsProcessing(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [setNetlistRows, setData, setAppState]);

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
      
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="z-10 text-center mb-10">
        <h2 className="text-3xl text-white font-bold tracking-[0.4em] uppercase mb-4">Initialize Sequence</h2>
        <p className="text-[#00f0ff]/60 tracking-widest text-xs">AWAITING LEGACY DIAGRAM FOR AI VISION EXTRACTION</p>
      </motion.div>

      <div className="z-10 w-full max-w-4xl flex flex-col gap-4">
        
        {/* DRAG AND DROP ZONE */}
        {!isProcessing && !error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            onDragOver={onDragOver}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full h-64 rounded-lg border-[1px] border-dashed flex flex-col items-center justify-center transition-all cursor-pointer ${
              isDragging ? 'border-[#00f0ff] bg-[#00f0ff]/5 shadow-[0_0_30px_rgba(0,240,255,0.1)]' : 'border-white/20 bg-white/5 hover:border-[#00f0ff]/50'
            }`}
          >
            <input 
              type="file" 
              accept=".jpg,.jpeg,.png,.pdf,.svg,.tiff,.bmp" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])} 
            />
            <Upload size={48} className={`mb-6 ${isDragging ? 'text-[#00f0ff]' : 'text-white/40'}`} />
            <h3 className="text-lg font-bold text-white mb-2 tracking-[0.2em]">UPLOAD SCHEMATIC DATA</h3>
            <p className="text-[10px] text-white/40 tracking-[0.3em]">DRAG & DROP (JPG, PNG, PDF, SVG)</p>
          </motion.div>
        )}

        {/* PROCESSING TERMINAL ZONE */}
        {isProcessing && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full bg-[#0a0a0a] border border-[#00f0ff]/30 rounded-lg shadow-[0_0_40px_rgba(0,240,255,0.1)] overflow-hidden flex flex-col h-80">
            
            {/* Terminal Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#00f0ff]/10 border-b border-[#00f0ff]/20">
              <div className="flex items-center gap-2 text-[#00f0ff]">
                <TerminalSquare size={16} />
                <span className="text-xs font-bold tracking-[0.2em]">AETHER PIPELINE ACTIVE</span>
              </div>
              <div className="flex items-center gap-2 text-white">
                <Timer size={16} className={isProcessing ? "animate-pulse text-[#00f0ff]" : ""} />
                <span className="text-sm font-bold tracking-widest w-16 text-right">{elapsedTime}s</span>
              </div>
            </div>

            {/* Terminal Logs */}
            <div className="flex-1 p-4 overflow-y-auto font-mono text-[11px] leading-relaxed flex flex-col justify-end">
              <div className="space-y-2 flex flex-col justify-end min-h-full">
                <AnimatePresence>
                  {logs.map((log, i) => (
                    <motion.div 
                      key={i} 
                      initial={{ opacity: 0, x: -10 }} 
                      animate={{ opacity: 1, x: 0 }} 
                      className={`${log.includes('SUCCESS') ? 'text-green-400 font-bold' : log.includes('ERROR') ? 'text-red-500 font-bold' : log.includes('AETHER') ? 'text-[#00f0ff]' : 'text-gray-400'}`}
                    >
                      <span className="text-gray-600 mr-2">[{elapsedTime}]</span> {log}
                    </motion.div>
                  ))}
                  <motion.div animate={{ opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} className="w-2 h-3 bg-[#00f0ff] mt-2 inline-block" />
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {/* ERROR STATE */}
        {error && !isProcessing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex flex-col items-center justify-center p-6 border border-red-500/30 bg-red-500/5 rounded-lg text-center">
            <AlertCircle size={32} className="text-red-500 mb-4" />
            <p className="text-red-500 text-sm tracking-widest font-bold mb-6">{error}</p>
            <div className="flex gap-4">
               <button onClick={() => setError(null)} className="px-6 py-2 bg-red-500/20 text-red-400 hover:bg-red-500/40 transition-colors rounded text-xs tracking-[0.2em]">
                 ACKNOWLEDGE & RESTART
               </button>
               {error.includes("Fallback to Demo") && (
                 <button onClick={simulatePipeline} className="px-6 py-2 bg-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/40 transition-colors rounded text-xs tracking-[0.2em]">
                   RUN DEMO
                 </button>
               )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};