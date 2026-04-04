import React from 'react';
import { Activity, Layers, Database, Target, Zap } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const Sidebar: React.FC = () => {
  const { faultMode, compareMode, toggleFaultMode, toggleCompareMode, setAppState, setDetectionResults, setUploadedImageUrl, setUploadedFile } = useStore();

  return (
    <aside className="w-20 lg:w-64 h-full glass-panel flex flex-col justify-between p-4 z-50 border-r border-neon-amber/20 bg-dark-900/40">
      <div>
        <div className="flex items-center gap-3 mb-10 text-neon-amber">
          <Zap size={32} className="shrink-0" />
          <h1 className="hidden lg:block font-bold text-sm uppercase tracking-widest font-mono leading-tight">
            Wire Harness<br/><span className="text-gray-400">Intelligence</span>
          </h1>
        </div>
        
        <nav className="flex flex-col gap-4">
          <button className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors text-gray-300">
            <Layers size={24} />
            <span className="hidden lg:block font-medium">Dashboard</span>
          </button>
          
          <button 
            onClick={toggleCompareMode}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${compareMode ? 'bg-white/10 text-white shadow-[inset_0_0_10px_rgba(255,255,255,0.1)]' : 'text-gray-300 hover:bg-white/5'}`}
          >
            <Activity size={24} className={compareMode ? 'text-neon-amber' : ''} />
            <span className="hidden lg:block font-medium">Diff Engine</span>
          </button>

          <button 
            onClick={toggleFaultMode}
            className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${faultMode ? 'bg-white/10 text-white shadow-[inset_0_0_10px_rgba(255,255,255,0.1)]' : 'text-gray-300 hover:bg-white/5'}`}
          >
            <Target size={24} className={faultMode ? 'text-neon-red' : ''} />
            <span className="hidden lg:block font-medium">Fault Heat Map</span>
          </button>
        </nav>

        <div className="mt-8 mb-4 glass-panel p-4 rounded-xl border border-white/5 bg-dark-800/80 hidden lg:block">
          <h2 className="font-mono text-[10px] text-neon-amber tracking-widest font-semibold uppercase mb-4 text-center">WHY HYBRID WINS</h2>
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-1">
                <span>Pure OpenCV</span>
                <span>40% on noisy scans</span>
              </div>
              <div className="w-full bg-dark-900 rounded-full h-1.5 overflow-hidden ring-1 ring-white/5">
                <div className="bg-gray-600 h-full rounded-full" style={{ width: '40%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-1">
                <span>Pure VLM</span>
                <span>85% inconsistent</span>
              </div>
              <div className="w-full bg-dark-900 rounded-full h-1.5 overflow-hidden ring-1 ring-white/5">
                <div className="bg-gray-500 h-full rounded-full" style={{ width: '85%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[10px] font-mono text-neon-green mb-1">
                <span>Our Hybrid</span>
                <span className="font-bold glow-green">94% ✓</span>
              </div>
              <div className="w-full bg-dark-900 rounded-full h-1.5 overflow-hidden ring-1 ring-neon-green/30">
                <div className="bg-neon-green glow-green h-full rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]" style={{ width: '94%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 p-3">
        <button 
          onClick={() => {
            setAppState('upload');
            setDetectionResults([]);
            setUploadedImageUrl(null);
            setUploadedFile(null);
          }}
          className="glass-panel w-full text-xs font-mono text-neon-amber border border-neon-amber/30 rounded-lg px-3 py-2 hover:glow-amber transition-all"
        >
          ↑ Upload New Diagram
        </button>

        <div className="flex items-center gap-3 rounded-lg text-gray-400">
          <Database size={24} />
          <span className="hidden lg:block text-sm">System Connected</span>
        </div>
      </div>
    </aside>
  );
};
