import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Clock, CheckCircle, Loader2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { mockDetectionResults } from '../../mockData';
import { analyzeDiagram } from '../../api/analyzeApi';

interface Stage {
  id: number;
  name: string;
  duration: number;
}

const STAGES: Stage[] = [
  { id: 1, name: 'OpenCV Preprocessing', duration: 1200 },
  { id: 2, name: 'Florence-2 Detection', duration: 3800 },
  { id: 3, name: 'OpenCV Post-processing', duration: 900 },
  { id: 4, name: 'Netlist Export', duration: 200 }
];

export const PipelineProgress: React.FC<{ isRunning: boolean; onComplete: () => void }> = ({ isRunning, onComplete }) => {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const { setDetectionResults, setApiNetlist, setIsDemoMode, uploadedFile } = useStore();
  const hasCalledComplete = useRef(false);

  useEffect(() => {
    if (!isRunning || completed) return;

    let timeoutId: ReturnType<typeof setTimeout>;
    
    const totalDuration = STAGES.reduce((acc, stage) => acc + stage.duration, 0);
    const startTime = Date.now();
    
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min((elapsed / totalDuration) * 100, 100);
      setProgress(pct);
    }, 50);

    const runStage = (index: number) => {
      if (index >= STAGES.length) {
        clearInterval(intervalId);
        setProgress(100);
        
        // Call backend API
        const doAnalysis = async () => {
          if (uploadedFile) {
            try {
              const result = await analyzeDiagram(uploadedFile);
              setDetectionResults(result.components);
              setApiNetlist(result.netlist);
              // If we got mock data back (fallback), it's demo mode
              const isDemo = result.components === mockDetectionResults;
              setIsDemoMode(isDemo);
            } catch {
              setDetectionResults(mockDetectionResults);
              setIsDemoMode(true);
            }
          } else {
            setDetectionResults(mockDetectionResults);
            setIsDemoMode(true);
          }
          
          timeoutId = setTimeout(() => {
            if (!hasCalledComplete.current) {
              hasCalledComplete.current = true;
              setCompleted(true);
              onComplete();
            }
          }, 500);
        };
        
        doAnalysis();
        return;
      }
      
      const stage = STAGES[index];
      timeoutId = setTimeout(() => {
        setCurrentStageIndex(index + 1);
        runStage(index + 1);
      }, stage.duration);
    };

    runStage(0);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(intervalId);
    };
  }, [isRunning]); // only re-run if isRunning changes

  return (
    <div className="flex w-full h-full bg-dark-900 items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel w-full max-w-2xl rounded-2xl p-8 relative overflow-hidden ring-1 ring-white/5 shadow-2xl"
      >
        <div className="absolute top-0 left-0 h-1 bg-white/10 w-full">
          <div 
            className="h-full bg-neon-amber transition-all duration-75 ease-linear glow-amber"
            style={{ width: `${progress}%` }}
          />
        </div>

        <h2 className="text-xl font-bold tracking-[0.2em] text-gray-200 uppercase mb-8 text-center font-mono">
          Neural Analysis Pipeline
        </h2>

        <div className="flex flex-col gap-4 font-mono">
          {STAGES.map((stage, index) => {
            const isPending = index > currentStageIndex;
            const isRunningStage = index === currentStageIndex;
            const isCompleted = index < currentStageIndex;

            return (
              <div 
                key={stage.id} 
                className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${
                  isRunningStage ? 'bg-dark-800 border-neon-amber/50 glow-amber' :
                  isCompleted ? 'bg-dark-800/10 border-neon-green/30' :
                  'bg-transparent border-white/5 opacity-50'
                }`}
              >
                <div className="flex items-center gap-4">
                  <span className={`w-8 h-8 flex items-center justify-center rounded-full text-xs font-bold border ${
                    isRunningStage ? 'border-neon-amber text-neon-amber' :
                    isCompleted ? 'border-neon-green text-neon-green' :
                    'border-gray-600 text-gray-500'
                  }`}>
                    {stage.id}
                  </span>
                  
                  <span className={`text-sm tracking-wider ${
                    isRunningStage ? 'text-gray-200' :
                    isCompleted ? 'text-gray-400' :
                    'text-gray-500'
                  }`}>
                    {stage.name}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {isCompleted && (
                    <>
                      <span className="text-xs text-neon-green/70">{(stage.duration / 1000).toFixed(1)}s</span>
                      <CheckCircle className="w-5 h-5 text-neon-green glow-green" />
                    </>
                  )}
                  {isRunningStage && (
                    <Loader2 className="w-5 h-5 text-neon-amber animate-spin glow-amber" />
                  )}
                  {isPending && (
                     <Clock className="w-5 h-5 text-gray-600" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
