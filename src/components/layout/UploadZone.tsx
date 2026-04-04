import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileDown, AlertCircle } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const UploadZone = () => {
  const { setAppState, setData } = useStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    
    // Optional frontend validation to ensure they upload an image
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError("INVALID FORMAT: Please upload a JPG or PNG image.");
      return;
    }

    setError(null);
    setIsProcessing(true);

    try {
      // 1. Prepare Multipart Form Data
      const formData = new FormData();
      formData.append("file", file);

      // 2. POST directly to our new Claude Vision Endpoint
      const uploadRes = await fetch("http://localhost:8000/upload-legacy-image", {
        method: "POST",
        body: formData,
      });
      
      // Handle HTTP errors cleanly
      if (!uploadRes.ok) {
        const errorData = await uploadRes.json().catch(() => null);
        throw new Error(errorData?.detail || "Vision analysis failed");
      }

      // 3. Extract the JSON payload (Claude's draft netlist)
      const result = await uploadRes.json();

      // 4. Update Global Store and Redirect to the 3D Dashboard
      setData(result.data);
      setAppState('dashboard');

    } catch (err: any) {
      console.error("Backend error:", err);
      // Give a highly specific error message based on the failure
      setError(err.message === "Failed to fetch" 
        ? "NEURAL LINK FAILURE: Ensure Python backend is running on port 8000" 
        : `PROCESSING ERROR: ${err.message}`);
    } finally {
      setIsProcessing(false);
      // Reset input so the user can upload the same file again if they want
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

  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-8 bg-[#050505] relative overflow-hidden font-mono">
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 pointer-events-none opacity-10" 
           style={{ backgroundImage: 'linear-gradient(#00f0ff 1px, transparent 1px), linear-gradient(90deg, #00f0ff 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="z-10 text-center mb-12">
        <h2 className="text-3xl text-white font-bold tracking-[0.4em] uppercase mb-4">Initialize Sequence</h2>
        <p className="text-[#00f0ff]/60 tracking-widest text-xs">AWAITING LEGACY DIAGRAM FOR AI VISION EXTRACTION</p>
      </motion.div>

      <motion.div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`z-10 w-full max-w-4xl h-80 rounded-sm border-[1px] border-dashed flex items-center justify-center transition-all cursor-pointer ${
          isDragging 
            ? 'border-[#00f0ff] bg-[#00f0ff]/5 shadow-[0_0_30px_rgba(0,240,255,0.1)]' 
            : 'border-white/20 bg-white/5 hover:border-[#00f0ff]/50'
        } ${isProcessing ? 'pointer-events-none opacity-50' : ''}`}
      >
        <input 
          type="file" 
          accept="image/jpeg, image/png" 
          ref={fileInputRef} 
          className="hidden" 
          onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])} 
        />
        
        <div className="flex flex-col items-center gap-6">
          {isProcessing ? (
             <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}>
               <FileDown size={48} className="text-[#00f0ff]" />
             </motion.div>
          ) : (
            <Upload size={48} className={isDragging ? 'text-[#00f0ff]' : 'text-white/40'} />
          )}

          <div className="text-center">
            {isProcessing ? (
              <h3 className="text-lg font-bold text-[#00f0ff] animate-pulse tracking-[0.2em]">CLAUDE VISION ANALYZING...</h3>
            ) : (
              <>
                <h3 className="text-lg font-bold text-white mb-2 tracking-[0.2em]">UPLOAD LEGACY DRAWING</h3>
                <p className="text-[10px] text-white/40 tracking-[0.3em]">DRAG & DROP OR CLICK TO BROWSE (JPG/PNG)</p>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {error && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 flex items-center gap-2 text-red-500 text-xs tracking-widest bg-red-500/10 px-4 py-2 border border-red-500/20">
          <AlertCircle size={14} /> {error}
        </motion.div>
      )}
    </div>
  );
};