import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { useStore } from './store/useStore';
import { ExportPanel } from './components/panels/ExportPanel';
import { InspectorPanel } from './components/panels/InspectorPanel';
import { AccuracyPanel } from './components/panels/AccuracyPanel';
// --- 1. NEW AI PREDICTION IMPORT ---
import { AIPredictionPanel } from './components/panels/AIPredictionPanel'; 
import { Settings2, Activity, Download } from 'lucide-react'; 

function App() {
  // --- 2. ADD faultMode TO DESTRUCTURED STORE VARIABLES ---
  const { appState, setAppState, faultMode } = useStore();
  
  // State to control the right panel tabs
  const [activeTab, setActiveTab] = useState<'inspector' | 'accuracy' | 'export'>('inspector');

  return (
    <div className="flex h-screen w-full bg-dark-950 text-gray-200 overflow-hidden font-sans selection:bg-[#00f0ff]/30">
      <AnimatePresence mode="wait">
        {appState === 'splash' && <SplashScreen key="splash" onComplete={() => setAppState('upload')} />}

        {appState === 'upload' && (
          <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex w-full h-full">
            <Sidebar />
            <main className="flex-1 flex p-4"><UploadZone /></main>
          </motion.div>
        )}

        {appState === 'dashboard' && (
          <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex w-full h-full">
            <Sidebar />
            
            {/* TIGHT IDE-STYLE WORKSPACE */}
            <main className="flex-1 flex p-2 gap-2 overflow-hidden bg-dark-950 relative">
              
              

              {/* LEFT: Massive Interactive Canvas (70%) */}
              <div className="flex-[7] min-w-0 bg-[#050505] rounded-lg border border-white/10 overflow-hidden relative shadow-2xl flex flex-col">
                  <div className="absolute top-0 left-0 w-full p-3 z-10 bg-gradient-to-b from-black/80 to-transparent pointer-events-none flex justify-between">
                    <h2 className="font-semibold text-[10px] tracking-[0.2em] text-[#00f0ff] uppercase font-mono">Schematic Canvas</h2>
                    <span className="text-[10px] text-gray-500 font-mono tracking-widest">SCROLL: ZOOM | DRAG: PAN</span>
                  </div>
                  <div className="flex-1 w-full h-full">
                    <Viewer2D />
                  </div>
              </div>

              {/* RIGHT: Unified Tabbed Panel (30%) */}
              <div className="flex-[3] min-w-[320px] max-w-[450px] flex flex-col h-full bg-[#0a0a0a] rounded-lg border border-white/10 shadow-2xl overflow-hidden">
                  
                  {/* TAB NAVIGATION HEADER */}
                  <div className="flex border-b border-white/10 bg-dark-900/80 shrink-0">
                      <button 
                        onClick={() => setActiveTab('inspector')} 
                        className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'inspector' ? 'text-[#00f0ff] border-b-2 border-[#00f0ff] bg-[#00f0ff]/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                      >
                          <Settings2 size={14} /> Inspector
                      </button>
                      <button 
                        onClick={() => setActiveTab('accuracy')} 
                        className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'accuracy' ? 'text-green-400 border-b-2 border-green-400 bg-green-400/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                      >
                          <Activity size={14} /> Accuracy
                      </button>
                      <button 
                        onClick={() => setActiveTab('export')} 
                        className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'export' ? 'text-neon-amber border-b-2 border-neon-amber bg-neon-amber/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                      >
                          <Download size={14} /> Export
                      </button>
                  </div>

                  {/* TAB CONTENT AREA */}
                  <div className="flex-1 relative overflow-hidden bg-[#0a0a0a]">
                      <AnimatePresence mode="wait">
                          {activeTab === 'inspector' && (
                              <motion.div key="inspector" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} transition={{duration:0.2}} className="absolute inset-0">
                                  <InspectorPanel />
                              </motion.div>
                          )}
                          {activeTab === 'accuracy' && (
                              <motion.div key="accuracy" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} transition={{duration:0.2}} className="absolute inset-0">
                                  <AccuracyPanel />
                              </motion.div>
                          )}
                          {activeTab === 'export' && (
                              <motion.div key="export" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} transition={{duration:0.2}} className="absolute inset-0">
                                  <ExportPanel />
                              </motion.div>
                          )}
                      </AnimatePresence>
                  </div>

              </div>
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;