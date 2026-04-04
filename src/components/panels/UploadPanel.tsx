import React, { useState, useRef } from 'react';
import { UploadCloud, File as FileIcon, X, Loader2, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface UploadPanelProps {
  onAnalyze: (file: File) => void;
}

export function UploadPanel({ onAnalyze }: UploadPanelProps) {
  const { selectedFile, previewUrl, setSelectedFile } = useStore();
  const [isHovering, setIsHovering] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSelectedFile(file, url);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsHovering(true);
  };

  const onDragLeave = () => {
    setIsHovering(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsHovering(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile) return;
    setIsAnalyzing(true);
    try {
      await onAnalyze(selectedFile);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null, null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="w-full max-w-2xl bg-dark-800/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-semibold text-white tracking-wide font-mono">Upload Schematic</h2>
        <p className="text-gray-400 mt-2">Initialize the Wire Harness Intelligence Engine</p>
      </div>

      {!selectedFile ? (
        <div 
          className={`border-2 border-dashed rounded-xl p-12 transition-all cursor-pointer flex flex-col items-center justify-center gap-4
            ${isHovering ? 'border-neon-amber bg-neon-amber/5 scale-[1.02]' : 'border-white/10 hover:border-white/20 bg-dark-900/50'}`}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="p-4 bg-dark-800 rounded-full border border-white/5 shadow-inner">
            <UploadCloud className={`w-10 h-10 ${isHovering ? 'text-neon-amber' : 'text-gray-400'}`} />
          </div>
          <div className="text-center">
            <p className="text-lg text-gray-200 font-medium">Drop your wiring diagram here</p>
            <p className="text-sm text-gray-400 mt-2">Supports: JPG, PNG, PDF, TIFF</p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={(e) => handleFileSelect(e.target.files?.[0] || null)} 
            className="hidden" 
            accept="image/png, image/jpeg, image/tiff, application/pdf"
          />
        </div>
      ) : (
        <div className="animate-in fade-in zoom-in duration-300">
          <div className="relative bg-dark-900/50 rounded-xl border border-white/10 p-4 mb-6">
            <button 
              onClick={clearFile}
              disabled={isAnalyzing}
              className="absolute -top-3 -right-3 p-1.5 bg-dark-800 border border-white/10 rounded-full text-gray-400 hover:text-white hover:border-red-500/50 transition-colors z-10 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-lg overflow-hidden bg-dark-800 border border-white/5 flex shrink-0">
                {selectedFile.type.startsWith('image/') ? (
                   <img src={previewUrl!} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                   <div className="w-full h-full flex items-center justify-center">
                     <FileIcon className="w-8 h-8 text-gray-500" />
                   </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate" title={selectedFile.name}>{selectedFile.name}</p>
                <p className="text-sm text-gray-400 mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <div className="mt-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-neon-green/10 text-neon-green text-xs font-mono border border-neon-green/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse"></span>
                  Ready for analysis
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleStartAnalysis}
            disabled={isAnalyzing}
            className="w-full relative group overflow-hidden bg-neon-amber hover:bg-amber-400 text-dark-900 font-semibold py-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="font-mono uppercase tracking-wider text-sm">Analyzing Diagram...</span>
              </>
            ) : (
              <>
                <span className="font-mono uppercase tracking-wider text-sm">Analyze Diagram</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                <div className="absolute inset-0 block bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[150%] group-hover:translate-x-[150%] duration-1000 transition-transform skew-x-12"></div>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
