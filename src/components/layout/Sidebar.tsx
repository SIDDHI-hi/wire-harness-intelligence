import React from 'react';
import { Activity, Database, Target, Zap, Plus, Table, Network, Box } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const Sidebar: React.FC = () => {
  const { 
    faultMode, compareMode, toggleFaultMode, toggleCompareMode,
    viewMode, setViewMode, resetSession 
  } = useStore();

  return (
    <aside className="w-20 lg:w-64 h-full bg-[#050505] flex flex-col justify-between p-4 z-50 border-r border-white/10 font-mono">
      <div>
        {/* Logo */}
        <div className="flex items-center gap-3 mb-8 text-[#00E5FF]">
          <Zap size={32} className="shrink-0" />
          <h1 className="hidden lg:block font-bold text-sm uppercase tracking-widest leading-tight">
            Wire Harness<br/><span className="text-white/40">Intelligence</span>
          </h1>
        </div>

        {/* New Project Button */}
        <button 
          onClick={resetSession}
          className="hidden lg:flex w-full items-center justify-center gap-2 mb-8 px-4 py-3 rounded bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20 hover:bg-[#00E5FF]/20 transition-all text-[11px] font-bold tracking-[0.2em]"
        >
          <Plus size={16} /> NEW EXTRACTION
        </button>
        {/* Mobile New Project Button */}
        <button 
          onClick={resetSession}
          className="lg:hidden w-full flex items-center justify-center mb-8 p-3 rounded bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20 hover:bg-[#00E5FF]/20 transition-all"
        >
          <Plus size={20} />
        </button>

        {/* --- VIEW MODES --- */}
        <div className="mb-6">
          <h2 className="hidden lg:block text-[10px] text-white/40 tracking-[0.3em] font-bold mb-3 px-2">VIEWPORT</h2>
          <nav className="flex flex-col gap-2">
            
            <button 
              onClick={() => setViewMode('netlist')}
              className={`flex items-center gap-3 p-3 rounded transition-all ${viewMode === 'netlist' ? 'bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20' : 'text-gray-400 hover:bg-white/5 border border-transparent'}`}
            >
              <Table size={20} />
              <span className="hidden lg:block text-xs font-bold tracking-widest">RAW NETLIST</span>
            </button>

            <button 
              onClick={() => setViewMode('viewer2d')}
              className={`flex items-center gap-3 p-3 rounded transition-all ${viewMode === 'viewer2d' ? 'bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20' : 'text-gray-400 hover:bg-white/5 border border-transparent'}`}
            >
              <Network size={20} />
              <span className="hidden lg:block text-xs font-bold tracking-widest">2D SCHEMATIC</span>
            </button>

            <button 
              onClick={() => setViewMode('viewer3d')}
              className={`flex items-center gap-3 p-3 rounded transition-all ${viewMode === 'viewer3d' ? 'bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20' : 'text-gray-400 hover:bg-white/5 border border-transparent'}`}
            >
              <Box size={20} />
              <span className="hidden lg:block text-xs font-bold tracking-widest">3D DIGITAL TWIN</span>
            </button>

          </nav>
        </div>

        {/* --- ANALYSIS TOOLS --- */}
        <div>
          <h2 className="hidden lg:block text-[10px] text-white/40 tracking-[0.3em] font-bold mb-3 px-2">ANALYSIS</h2>
          <nav className="flex flex-col gap-2">
            <button 
              onClick={toggleCompareMode}
              className={`flex items-center gap-3 p-3 rounded transition-all ${compareMode ? 'bg-white/10 text-white border border-white/20' : 'text-gray-400 hover:bg-white/5 border border-transparent'}`}
            >
              <Activity size={20} className={compareMode ? 'text-[#00E5FF]' : ''} />
              <span className="hidden lg:block text-xs font-bold tracking-widest">DIFF ENGINE</span>
            </button>

            <button 
              onClick={toggleFaultMode}
              className={`flex items-center gap-3 p-3 rounded transition-all ${faultMode ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'text-gray-400 hover:bg-white/5 border border-transparent'}`}
            >
              <Target size={20} className={faultMode ? 'text-red-500' : ''} />
              <span className="hidden lg:block text-xs font-bold tracking-widest">FAULT HEAT MAP</span>
            </button>
          </nav>
        </div>

      </div>

      <div className="flex items-center gap-3 p-3 rounded text-gray-500 border border-white/5 bg-white/5">
        <Database size={20} className="text-green-500" />
        <span className="hidden lg:block text-[10px] font-bold tracking-widest uppercase">SQLite Connected</span>
      </div>
    </aside>
  );
};  