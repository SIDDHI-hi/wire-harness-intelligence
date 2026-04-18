import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
import { Viewer3D } from './components/viewers/Viewer3D';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { useStore } from './store/useStore';
import { ExportPanel } from './components/panels/ExportPanel';
import { InspectorPanel } from './components/panels/InspectorPanel';
import { AccuracyPanel } from './components/panels/AccuracyPanel';
import { AnalysisPanel } from './components/panels/AnalysisPanel';
import { PredictionPanel } from './components/panels/PredictionPanel';
import { Settings2, Activity, Download, Zap, TrendingDown } from 'lucide-react'; 

// --- UPGRADED COMPONENT: Enterprise Netlist Table ---
const NetlistTable = () => {
  const { data } = useStore();
  const rawNodes = data?.nodes || data?.connectors || [];
  const rawWires = data?.connections || data?.wires || [];

  return (
    <div className="absolute inset-0 overflow-y-auto overflow-x-hidden bg-[#050505] p-6 pt-14 font-mono text-[11px] text-gray-300 flex flex-col gap-8 pb-20">
      
      {/* NODES TABLE */}
      <div className="bg-[#0A0A0A] border border-white/10 rounded-lg overflow-hidden shadow-xl shrink-0">
        <div className="p-3 bg-[#00E5FF]/10 border-b border-[#00E5FF]/20 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
          <h4 className="text-[#00E5FF] font-bold tracking-widest uppercase">Nodes / Components</h4>
          <span className="bg-[#00E5FF]/20 text-[#00E5FF] px-2 py-0.5 rounded text-[9px]">{rawNodes.length} Total</span>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 text-gray-500 tracking-widest border-b border-white/5">
              <th className="p-3 font-normal">ID</th>
              <th className="p-3 font-normal">Label</th>
              <th className="p-3 font-normal">3D Vector (X, Y, Z)</th>
            </tr>
          </thead>
          <tbody>
            {rawNodes.map((n: any, i: number) => (
              <tr key={n.id || i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-3 text-white font-semibold">{n.id}</td>
                <td className="p-3">{n.label || "N/A"}</td>
                <td className="p-3 text-gray-500">
                  {n.coordinates_3d ? `[${Math.round(n.coordinates_3d.x)}, ${Math.round(n.coordinates_3d.y)}, ${Math.round(n.coordinates_3d.z)}]` : 'Auto-Layout'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CONNECTIONS TABLE */}
      <div className="bg-[#0A0A0A] border border-white/10 rounded-lg overflow-hidden shadow-xl shrink-0">
        <div className="p-3 bg-green-500/10 border-b border-green-500/20 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
          <h4 className="text-green-400 font-bold tracking-widest uppercase">Wire Connections</h4>
          <span className="bg-green-500/20 text-green-400 px-2 py-0.5 rounded text-[9px]">{rawWires.length} Total</span>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 text-gray-500 tracking-widest border-b border-white/5">
              <th className="p-3 font-normal">Source Node</th>
              <th className="p-3 font-normal">Target Node</th>
              <th className="p-3 font-normal">Wire Color</th>
              <th className="p-3 font-normal">AI Confidence</th>
            </tr>
          </thead>
          <tbody>
            {rawWires.map((w: any, i: number) => (
              <tr key={w.id || i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="p-3 text-white">{w.source}</td>
                <td className="p-3 text-white">{w.target}</td>
                <td className="p-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: w.wire_color?.toLowerCase() || '#00E5FF' }} />
                  {w.wire_color || "Default"}
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-[9px] ${w.confidence > 90 ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}`}>
                    {w.confidence ? `${w.confidence}%` : 'N/A'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
};

function App() {
  const { appState, setAppState, viewMode, undo } = useStore();
  
  const [activeTab, setActiveTab] = useState<'inspector' | 'accuracy' | 'export' | 'analysis' | 'prediction'>('inspector');

  // --- NEW: GLOBAL CTRL+Z LISTENER ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Supports both Windows (Ctrl) and Mac (Cmd)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault(); // Prevents browser default undo behavior
        undo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo]);

  return (
    <div className="flex h-screen w-full bg-[#050505] text-gray-200 overflow-hidden font-sans selection:bg-[#00f0ff]/30">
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
            
            <main className="flex-1 flex p-2 gap-2 overflow-hidden bg-[#050505]">
              
              {/* LEFT: Massive Interactive Canvas (70%) */}
              <div className="flex-[7] min-w-0 bg-[#0a0a0a] rounded-lg border border-white/10 overflow-hidden relative shadow-2xl flex flex-col">
                  <div className="absolute top-0 left-0 w-full p-3 z-20 bg-gradient-to-b from-black/90 to-transparent pointer-events-none flex justify-between items-center">
                    <h2 className="font-semibold text-[10px] tracking-[0.2em] text-[#00f0ff] uppercase font-mono">
                      {viewMode === 'netlist' && 'RAW NETLIST DATA'}
                      {viewMode === 'viewer2d' && '2D SCHEMATIC CANVAS'}
                      {viewMode === 'viewer3d' && '3D DIGITAL TWIN'}
                    </h2>
                    {viewMode === 'viewer2d' && <span className="text-[10px] text-gray-500 font-mono tracking-widest">SCROLL: ZOOM | DRAG: PAN</span>}
                    {viewMode === 'viewer3d' && <span className="text-[10px] text-gray-500 font-mono tracking-widest">DRAG: ROTATE | SCROLL: ZOOM</span>}
                  </div>
                  
                  {/* --- THE TRAFFIC COP --- */}
                  <div className="flex-1 w-full relative min-h-0 overflow-hidden">
                    {viewMode === 'netlist' && <NetlistTable />}
                    {viewMode === 'viewer2d' && <Viewer2D />}
                    {viewMode === 'viewer3d' && <Viewer3D />}
                  </div>
              </div>

              {/* RIGHT: Unified Tabbed Panel (30%) */}
              <div className="flex-[3] min-w-[320px] max-w-[450px] flex flex-col h-full bg-[#0a0a0a] rounded-lg border border-white/10 shadow-2xl overflow-hidden">
                  
                  {/* TAB NAVIGATION HEADER */}
                  <div className="flex border-b border-white/10 shrink-0">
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
                        className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'export' ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-500/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                      >
                          <Download size={14} /> Export
                      </button>
                      <button 
                        onClick={() => setActiveTab('analysis')} 
                        className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'analysis' ? 'text-[#00E5FF] border-b-2 border-[#00E5FF] bg-[#00E5FF]/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                      >
                          <Zap size={14} /> Analysis
                      </button>
                      <button 
                        onClick={() => setActiveTab('prediction')} 
                        className={`flex-1 py-4 text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-all ${activeTab === 'prediction' ? 'text-purple-400 border-b-2 border-purple-400 bg-purple-400/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                      >
                          <TrendingDown size={14} /> Predict
                      </button>
                  </div>

                  {/* TAB CONTENT AREA */}
                  <div className="flex-1 relative overflow-hidden bg-black">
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
                          {activeTab === 'analysis' && (
                              <motion.div key="analysis" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} transition={{duration:0.2}} className="absolute inset-0">
                                  <AnalysisPanel />
                              </motion.div>
                          )}
                          {activeTab === 'prediction' && (
                              <motion.div key="prediction" initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} exit={{opacity:0, y:-10}} transition={{duration:0.2}} className="absolute inset-0">
                                  <PredictionPanel />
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