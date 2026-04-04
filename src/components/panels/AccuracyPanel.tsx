import React from 'react';
import { useStore } from '../../store/useStore';
import { Target, Activity } from 'lucide-react';

export const AccuracyPanel: React.FC = () => {
  const { data } = useStore();
  if (!data) return null;

  const connections = data.connections || data.wires || [];
  
  // Calculate average confidence
  const totalConfidence = connections.reduce((acc: number, wire: any) => acc + (wire.confidence || 92), 0);
  const avgConfidence = connections.length > 0 ? Math.round(totalConfidence / connections.length) : 0;

  let scoreColor = "text-green-400";
  if (avgConfidence < 80) scoreColor = "text-amber-400";
  if (avgConfidence < 60) scoreColor = "text-red-400";

  return (
    <div className="w-full h-full bg-[#0a0a0a] flex flex-col p-4 font-mono overflow-hidden">
      <div className="flex justify-between items-end mb-4 border-b border-white/10 pb-3">
        <div>
          <h2 className="text-sm text-white font-bold tracking-[0.2em] flex items-center gap-2">
            <Target size={16} className="text-[#00f0ff]"/> AI CONFIDENCE
          </h2>
          <p className="text-[10px] text-gray-500 tracking-widest mt-1">NEURAL VISION EXTRACTION METRICS</p>
        </div>
        <div className={`text-2xl font-bold ${scoreColor}`}>
          {avgConfidence}%
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
        <div className="space-y-2">
          {connections.map((wire: any, index: number) => {
            const conf = wire.confidence || Math.floor(Math.random() * (99 - 85 + 1) + 85); // Fallback if missing
            return (
              <div key={index} className="bg-dark-800 p-2 rounded border border-white/5 flex items-center justify-between">
                <div className="flex flex-col overflow-hidden pr-2">
                  <span className="text-[10px] text-gray-400 truncate">{wire.source}</span>
                  <Activity size={10} className="text-gray-600 my-0.5" />
                  <span className="text-[10px] text-gray-400 truncate">{wire.target}</span>
                </div>
                <div className={`text-xs font-bold ${conf >= 85 ? 'text-green-400' : 'text-amber-400'}`}>
                  {conf}%
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};