// ===================================================================
// ProcessingStatus.tsx — Phase-by-phase progress indicator
// Shows pipeline progress with animated phase labels
// ===================================================================
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Eye, Type, GitBranch, Table2, CheckCircle2, Loader2 } from 'lucide-react';
import type { ProcessingPhase } from '../../mockData';

interface ProcessingStatusProps {
  phase: ProcessingPhase;
}

const PHASES = [
  { key: 'phase1', label: 'Preprocessing', sublabel: 'PDF → Clean Image', icon: Cpu, color: '#3b82f6' },
  { key: 'phase2', label: 'Detection', sublabel: 'YOLOv8 AI Inference', icon: Eye, color: '#22c55e' },
  { key: 'phase3', label: 'OCR', sublabel: 'Text Extraction', icon: Type, color: '#eab308' },
  { key: 'phase4', label: 'Routing', sublabel: 'Graph Pathfinding', icon: GitBranch, color: '#f97316' },
  { key: 'phase5', label: 'Assembly', sublabel: 'Netlist Build', icon: Table2, color: '#ef4444' },
];

const getPhaseIndex = (phase: ProcessingPhase): number => {
  const idx = PHASES.findIndex(p => p.key === phase);
  if (phase === 'complete') return PHASES.length;
  return idx;
};

export const ProcessingStatus: React.FC<ProcessingStatusProps> = ({ phase }) => {
  const currentIdx = getPhaseIndex(phase);
  const progress = phase === 'complete'
    ? 100
    : phase === 'uploading'
      ? 5
      : currentIdx >= 0
        ? ((currentIdx + 0.5) / PHASES.length) * 100
        : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="w-full max-w-2xl mx-auto"
    >
      {/* Progress Bar */}
      <div className="relative h-1.5 rounded-full bg-dark-700/80 overflow-hidden mb-8">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            background: `linear-gradient(90deg, #3b82f6, #22c55e, #eab308, #f97316, #ef4444)`,
          }}
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
        />
        {/* Glow effect */}
        <motion.div
          className="absolute inset-y-0 rounded-full blur-sm"
          style={{
            background: `linear-gradient(90deg, #3b82f6, #22c55e, #eab308, #f97316, #ef4444)`,
            opacity: 0.5,
          }}
          initial={{ width: '0%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
        />
      </div>

      {/* Phase Steps */}
      <div className="flex justify-between">
        {PHASES.map((p, i) => {
          const isActive = p.key === phase;
          const isComplete = currentIdx > i || phase === 'complete';
          const Icon = p.icon;

          return (
            <motion.div
              key={p.key}
              className="flex flex-col items-center gap-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              {/* Icon Circle */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                  isActive
                    ? 'ring-2 ring-offset-2 ring-offset-dark-900'
                    : isComplete
                      ? 'bg-opacity-100'
                      : 'bg-dark-700/50 opacity-40'
                }`}
                style={{
                  backgroundColor: isActive || isComplete ? p.color + '20' : undefined,
                  borderColor: isActive ? p.color : undefined,
                  ['--tw-ring-color' as any]: isActive ? p.color : undefined,
                  boxShadow: isActive ? `0 0 20px ${p.color}40` : undefined,
                }}
              >
                {isActive ? (
                  <Loader2 size={18} className="animate-spin" style={{ color: p.color }} />
                ) : isComplete ? (
                  <CheckCircle2 size={18} style={{ color: p.color }} />
                ) : (
                  <Icon size={18} className="text-gray-600" />
                )}
              </div>

              {/* Label */}
              <div className="text-center">
                <p
                  className={`text-[10px] font-semibold tracking-[0.15em] uppercase font-mono transition-colors ${
                    isActive ? 'text-white' : isComplete ? 'text-gray-400' : 'text-gray-600'
                  }`}
                  style={{ color: isActive ? p.color : undefined }}
                >
                  {p.label}
                </p>
                <AnimatePresence>
                  {isActive && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="text-[9px] text-gray-500 mt-0.5"
                    >
                      {p.sublabel}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};
