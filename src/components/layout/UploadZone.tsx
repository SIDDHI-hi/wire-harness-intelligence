import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, AlertCircle, Timer, TerminalSquare, Cpu, Image as ImageIcon, ServerCrash } from 'lucide-react';
import { useStore } from '../../store/useStore';

// --- NEW: Define a type for our logs so they remember their specific timestamp ---
type LogEntry = {
  time: string;
  text: string;
};

export const UploadZone = () => {
  const { setAppState, setData } = useStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Real-time tracking states
  const [elapsedTime, setElapsedTime] = useState("0.00");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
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
      // Calculate the exact time this log fired based on its delay
      const timeStr = (delay / 1000).toFixed(2);
      setLogs((prev) => [...prev, { time: timeStr, text: message }]);
    }, delay);
    logTimeoutsRef.current.push(timeoutId);
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      setError("FORMAT_ERROR: Please upload a valid JPG, PNG, PDF, or SVG file.");
      return;
    }

    // Reset UI for new upload
    setError(null);
    setIsProcessing(true);
    setLogs([{ time: "0.00", text: "[SYSTEM] Initializing extraction sequence..." }]);
    setElapsedTime("0.00");
    clearAllTimers();

    // Start Live Stopwatch (Updates every 50ms for a smooth counter)
    const startTime = Date.now();
    timerIntervalRef.current = window.setInterval(() => {
      setElapsedTime(((Date.now() - startTime) / 1000).toFixed(2));
    }, 50);

    try {
      // Schedule the terminal logs to simulate real-time backend steps
      addLog(`[INGEST] Uploaded ${file.name} (${(file.size / 1024).toFixed(1)} KB)`, 200);
      addLog("[OPENCV] Normalizing document format...", 800);
      addLog("[OPENCV] Applying Gaussian blur & Adaptive Thresholding...", 1800);
      addLog("[OPENCV] Binarization complete. Extracting topological map...", 3000);
      addLog("[AETHER AI] Booting Gemini Vision-Language model...", 4200);
      addLog("[AETHER AI] Analyzing spatial component coordinates...", 5500);
      addLog("[AETHER AI] Tracing electrical wire paths...", 7000);
      addLog("[SYSTEM] Parsing final neural confidence scores...", 8500);

      const formData = new FormData();
      formData.append("file", file);

      // Hit our multi-stage Python backend
      const uploadRes = await fetch("http://localhost:8000/api/extract", {
        method: "POST",
        body: formData,
      });
      
      if (!uploadRes.ok) {
        const errorData = await uploadRes.json().catch(() => null);
        throw new Error(errorData?.detail || "SYSTEM_ERROR: Vision analysis failed unexpectedly.");
      }

      const result = await uploadRes.json();

      // Catch the explicit errors returned by our updated Python backend
      if (result.error) throw new Error(result.error);

      // Success! Stop timers and push final log
      clearAllTimers();
      const finalTime = ((Date.now() - startTime) / 1000).toFixed(2);
      setLogs((prev) => [...prev, { time: finalTime, text: "[SUCCESS] Netlist successfully compiled! Redirecting..." }]);
      
      // Tiny delay so the user sees the success message before the screen flips
      setTimeout(() => {
        setData(result);
        setAppState('dashboard');
      }, 800);

    } catch (err: any) {
      console.error("Backend error:", err);
      clearAllTimers();
      const failTime = ((Date.now() - startTime) / 1000).toFixed(2);
      setLogs((prev) => [...prev, { time: failTime, text: `[FATAL ERROR] Process terminated.` }]);
      
      // Format the error output
      let finalErrorMessage = err.message;
      if (finalErrorMessage === "Failed to fetch") {
        finalErrorMessage = "CONNECTION_ERROR: Neural Link Failure. Ensure Python backend is running on port 8000.";
      }
      
      setError(finalErrorMessage);
      setIsProcessing(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // Helper function to split the backend error into a clean Title and Description
  const getErrorDisplay = () => {
    if (!error) return { title: "", detail: "" };
    const parts = error.split(':');
    if (parts.length > 1) {
      return { title: parts[0].trim(), detail: parts.slice(1).join(':').trim() };
    }
    return { title: "PROCESSING_ERROR", detail: error };
  };

  const { title: errorTitle, detail: errorDetail } = getErrorDisplay();

  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-8 bg-[#050505] relative overflow-hidden font-mono">
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 pointer-events-none opacity-10" 
           style={{ backgroundImage: 'linear-gradient(#00f0ff 1px, transparent 1px), linear-gradient(90deg, #00f0ff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="z-10 text-center mb-10">
        <h2 className="text-3xl text-white font-bold tracking-[0.4em] uppercase mb-4">Initialize Sequence</h2>
        <p className="text-[#00f0ff]/60 tracking-widest text-xs">AWAITING LEGACY DIAGRAM FOR AI VISION EXTRACTION</p>
      </motion.div>

      <div className="z-10 w-full max-w-4xl flex flex-col gap-4">
        
        {/* DRAG AND DROP ZONE */}
        {!isProcessing && !error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full h-64 rounded-lg border-[1px] border-dashed flex flex-col items-center justify-center transition-all cursor-pointer ${
              isDragging ? 'border-[#00f0ff] bg-[#00f0ff]/5 shadow-[0_0_30px_rgba(0,240,255,0.1)]' : 'border-white/20 bg-white/5 hover:border-[#00f0ff]/50'
            }`}
          >
            <input 
              type="file" 
              accept="image/jpeg, image/png, application/pdf, image/svg+xml" 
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
                      className={`${log.text.includes('SUCCESS') ? 'text-green-400 font-bold' : log.text.includes('ERROR') ? 'text-red-500 font-bold' : log.text.includes('AETHER') ? 'text-[#00f0ff]' : 'text-gray-400'}`}
                    >
                      <span className="text-gray-600 mr-2">[{log.time}]</span> {log.text}
                    </motion.div>
                  ))}
                  <motion.div animate={{ opacity: [1, 0] }} transition={{ repeat: Infinity, duration: 0.8 }} className="w-2 h-3 bg-[#00f0ff] mt-2 inline-block" />
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {/* GRANULAR ERROR STATE */}
        {error && !isProcessing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex flex-col items-center justify-center p-8 border border-red-500/30 bg-[#0a0a0a] rounded-lg text-center shadow-2xl relative overflow-hidden">
            
            {/* Subtly tint the background based on error type */}
            <div className="absolute inset-0 bg-red-500/5 pointer-events-none"></div>

            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-500/10 mb-4 border border-red-500/20">
              {errorTitle.includes("IMAGE") || errorTitle.includes("VALIDATION") ? <ImageIcon size={28} className="text-red-500" /> : 
               errorTitle.includes("AI") ? <Cpu size={28} className="text-red-500" /> : 
               <ServerCrash size={28} className="text-red-500" />}
            </div>

            <h3 className="text-red-500 text-lg tracking-[0.2em] font-bold mb-2">{errorTitle}</h3>
            <p className="text-gray-400 text-xs tracking-wider max-w-md leading-relaxed mb-8">{errorDetail}</p>
            
            <button onClick={() => setError(null)} className="px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition-all rounded text-xs tracking-[0.2em] font-bold">
              ACKNOWLEDGE & RESTART
            </button>
          </motion.div>
        )}

      </div>
    </div>
  );
};