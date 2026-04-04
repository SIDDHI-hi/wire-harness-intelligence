import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const AIPredictionPanel: React.FC = () => {
  const { aiPredictions, isPredicting, analyzeTopology, data } = useStore();

  // Trigger the AI analysis automatically if we have data but no predictions yet
  useEffect(() => {
    if (data?.connectors?.length > 0 && aiPredictions.length === 0) {
      analyzeTopology();
    }
  }, [data]);

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case 'high': return 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]';
      case 'medium': return 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]';
      case 'low': return 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]';
      default: return 'bg-gray-500';
    }
  };

  const getSeverityText = (severity: string) => {
    switch(severity) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-amber-400';
      case 'low': return 'text-emerald-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="absolute top-4 right-4 w-96 bg-[#0a0f1e]/90 backdrop-blur-xl border border-[#1f2937] rounded-xl p-5 shadow-2xl z-30 flex flex-col max-h-[75vh]"
    >
      <div className="flex items-center gap-3 mb-5 border-b border-[#1f2937] pb-4">
        <div className="p-2 bg-blue-500/10 rounded-lg">
          <BrainCircuit className="text-blue-400" size={22} />
        </div>
        <div>
          <h3 className="text-gray-100 font-bold tracking-wide text-sm">AI Topology Analysis</h3>
          <p className="text-xs text-blue-400/80 animate-pulse font-mono mt-0.5">
            {isPredicting ? 'NEURAL MAPPING IN PROGRESS...' : 'SYSTEM EVALUATED'}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
        {isPredicting ? (
          <div className="flex flex-col items-center justify-center py-12 opacity-70">
            <BrainCircuit className="animate-spin mb-3 text-blue-500" size={32} />
            <span className="text-[10px] text-gray-400 tracking-widest font-mono">ANALYZING GRAPH TOPOLOGY</span>
          </div>
        ) : aiPredictions?.length > 0 ? (
          aiPredictions.map((pred, i) => (
            <motion.div 
              key={pred.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-[#111827] border border-[#1f2937] p-4 rounded-lg relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-2.5">
                <span className="font-mono text-sm text-gray-200 font-bold">{pred.id}</span>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${getSeverityText(pred.severity)}`}>
                  {pred.risk_percentage}% RISK
                </span>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full bg-gray-800/50 rounded-full mb-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pred.risk_percentage}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className={`h-full rounded-full ${getSeverityColor(pred.severity)}`}
                />
              </div>

              <div className="flex items-start gap-2.5">
                {pred.severity === 'high' ? (
                  <AlertTriangle size={14} className="text-red-400 mt-0.5 shrink-0" />
                ) : (
                  <ShieldCheck size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                )}
                <p className="text-xs text-gray-400 leading-relaxed">
                  {pred.reason}
                </p>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="text-center text-xs text-gray-500 py-4 font-mono">No topology data to analyze.</div>
        )}
      </div>
    </motion.div>
  );
};