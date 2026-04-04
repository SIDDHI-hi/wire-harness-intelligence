import React from 'react';
import { Layers, Database, Zap, Activity, BrainCircuit, AlertTriangle, ShieldCheck, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';

export const Sidebar: React.FC = () => {
  const { 
    compareMode, 
    toggleCompareMode,
    aiPredictions, 
    isPredicting, 
    analyzeTopology, 
    data 
  } = useStore();

  const handleRunAI = () => {
    if (!data || (!data.connectors && !data.nodes)) {
      alert("Please upload and analyze a schematic first!");
      return;
    }
    analyzeTopology();
  };

  return (
    // Slightly widened to w-72 on large screens to fit the AI cards nicely
    <aside className="w-20 lg:w-72 h-full glass-panel flex flex-col justify-between p-4 z-50 border-r border-neon-amber/20 bg-dark-900/40">
      
      {/* Scrollable upper section so AI results don't break the layout */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
        
        {/* LOGO */}
        <div className="flex items-center gap-3 mb-10 text-neon-amber">
          <Zap size={32} className="shrink-0" />
          <h1 className="hidden lg:block font-bold text-sm uppercase tracking-widest font-mono leading-tight">
            Wire Harness<br/><span className="text-gray-400">Intelligence</span>
          </h1>
        </div>
        
        <nav className="flex flex-col gap-4">
          <button className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors text-gray-300">
            <Layers size={24} className="shrink-0" />
            <span className="hidden lg:block font-medium">My Workspace</span>
          </button>
          
          <button 
            onClick={toggleCompareMode}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${compareMode ? 'bg-white/10 text-white shadow-[inset_0_0_10px_rgba(255,255,255,0.1)]' : 'text-gray-300 hover:bg-white/5'}`}
          >
            <Activity size={24} className={`shrink-0 ${compareMode ? 'text-neon-amber' : ''}`} />
            <span className="hidden lg:block font-medium">Diff Engine</span>
          </button>

          {/* --- NEW AI PREDICTION SECTION --- */}
          <div className="mt-4 border-t border-white/10 pt-4">
            
            {/* The Trigger Button */}
            <button 
              onClick={handleRunAI}
              disabled={isPredicting}
              className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all ${
                isPredicting 
                  ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' 
                  : 'bg-[#111827] border-[#1f2937] hover:border-blue-500/50 text-gray-300 hover:text-blue-400'
              }`}
            >
              {isPredicting ? <Loader2 size={24} className="animate-spin shrink-0" /> : <BrainCircuit size={24} className="shrink-0" />}
              <span className="hidden lg:block text-xs font-bold tracking-widest uppercase">
                {isPredicting ? 'Analyzing Graph...' : 'AI Fault Prediction'}
              </span>
            </button>

            {/* Inline Results Area (Only shows on large screens when sidebar is expanded) */}
            {aiPredictions && aiPredictions.length > 0 && (
              <div className="hidden lg:flex flex-col mt-3 space-y-3">
                {aiPredictions.map((pred: any, i: number) => (
                  <motion.div 
                    key={pred.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-[#0a0f1e] border border-[#1f2937] p-3 rounded-md shadow-lg"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-mono text-[10px] text-gray-200 font-bold truncate max-w-[120px]">
                        {pred.id}
                      </span>
                      <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-black/40 ${
                        pred.severity === 'high' ? 'text-red-400' : pred.severity === 'medium' ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {pred.risk_percentage}% RISK
                      </span>
                    </div>

                    <div className="flex items-start gap-2">
                      {pred.severity === 'high' ? (
                        <AlertTriangle size={12} className="text-red-400 mt-0.5 shrink-0" />
                      ) : (
                        <ShieldCheck size={12} className="text-emerald-400 mt-0.5 shrink-0" />
                      )}
                      <p className="text-[10px] text-gray-400 leading-snug">
                        {pred.reason}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* SYSTEM STATUS (Always at bottom) */}
      <div className="flex items-center gap-3 p-3 mt-4 rounded-lg text-gray-400 shrink-0">
        <Database size={24} className="shrink-0" />
        <span className="hidden lg:block text-sm">System Connected</span>
      </div>
    </aside>
  );
};