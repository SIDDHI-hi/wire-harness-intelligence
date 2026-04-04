// ===================================================================
// Sidebar.tsx — Enhanced sidebar with all navigation items
// Includes: Dashboard, Netlist, AR, Diff Engine, Fault Map toggles
// ===================================================================
import React from 'react';
import { 
  Activity, Layers, Database, Target, Zap, Table2, 
  Glasses, FileSpreadsheet, ChevronRight 
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';

export const Sidebar: React.FC = () => {
  const { 
    faultMode, compareMode, showNetlist, showAR, appState,
    toggleFaultMode, toggleCompareMode, toggleNetlist, toggleAR,
    activePanel, setActivePanel,
  } = useStore();

  const navItems = [
    {
      icon: Layers,
      label: 'Dashboard',
      active: activePanel === 'viewer' && !showNetlist && !showAR,
      onClick: () => { setActivePanel('viewer'); },
      color: 'text-white',
      description: '2D/3D Viewers',
    },
    {
      icon: Table2,
      label: 'Netlist Table',
      active: showNetlist,
      onClick: toggleNetlist,
      color: 'text-neon-amber',
      description: 'Wire Data',
    },
    {
      icon: Glasses,
      label: 'VR / AR',
      active: showAR,
      onClick: toggleAR,
      color: 'text-cyan-400',
      description: 'Meta Quest XR',
    },
    {
      icon: Activity,
      label: 'Diff Engine',
      active: compareMode,
      onClick: toggleCompareMode,
      color: 'text-neon-amber',
      description: 'Version Compare',
      divider: true,
    },
    {
      icon: Target,
      label: 'Fault Heat Map',
      active: faultMode,
      onClick: toggleFaultMode,
      color: 'text-neon-red',
      description: 'Risk Analysis',
    },
  ];

  return (
    <aside className="w-20 lg:w-64 h-full glass-panel flex flex-col justify-between p-3 lg:p-4 z-50 border-r border-white/5 bg-dark-900/60">
      <div>
        {/* ── Brand ── */}
        <div className="flex items-center gap-3 mb-8 px-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-amber/20 to-neon-amber/5 flex items-center justify-center border border-neon-amber/20 shadow-[0_0_15px_rgba(245,158,11,0.15)]">
            <Zap size={20} className="text-neon-amber" />
          </div>
          <div className="hidden lg:block">
            <h1 className="font-bold text-sm uppercase tracking-[0.15em] text-white leading-tight font-mono">
              Wire Harness
            </h1>
            <p className="text-[10px] text-gray-500 tracking-[0.2em] uppercase">Intelligence</p>
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex flex-col gap-1.5">
          {navItems.map((item, i) => (
            <React.Fragment key={item.label}>
              {item.divider && (
                <div className="my-2 border-t border-white/5" />
              )}
              <motion.button
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.97 }}
                onClick={item.onClick}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative overflow-hidden ${
                  item.active
                    ? 'bg-white/[0.08] text-white shadow-[inset_0_0_20px_rgba(255,255,255,0.05)]'
                    : 'text-gray-400 hover:bg-white/[0.04] hover:text-gray-200'
                }`}
                disabled={appState !== 'dashboard'}
                style={{ opacity: appState !== 'dashboard' ? 0.4 : 1 }}
              >
                {item.active && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full"
                    style={{ backgroundColor: item.color === 'text-neon-amber' ? '#f59e0b' : item.color === 'text-neon-red' ? '#ef4444' : item.color === 'text-cyan-400' ? '#22d3ee' : '#fff' }}
                  />
                )}

                <item.icon
                  size={20}
                  className={`shrink-0 transition-colors ${
                    item.active ? item.color : 'group-hover:text-gray-300'
                  }`}
                />
                <div className="hidden lg:block text-left">
                  <span className="block text-sm font-medium leading-tight">{item.label}</span>
                  <span className="block text-[10px] text-gray-600 leading-tight">{item.description}</span>
                </div>
                {item.active && (
                  <ChevronRight size={14} className="hidden lg:block ml-auto text-gray-600" />
                )}
              </motion.button>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* ── Status Bar ── */}
      <div className="px-2">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-dark-800/40 border border-white/5">
          <div className="relative">
            <Database size={18} className="text-gray-500" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          </div>
          <div className="hidden lg:block">
            <p className="text-[11px] text-gray-400 font-medium">System Online</p>
            <p className="text-[9px] text-gray-600 font-mono">Pipeline Ready</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
