import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
// We use Raj's Twin3D since it might have AR VR integration context or better models 
// Or we use Viewer3D from Ronit. Let's try Twin3D first, if it breaks we can use Viewer3D.
// Wait, the prompt says "from Rajs branch i want the frontend and ar vr logic", so Twin3D is from Raj. 
import { Twin3D } from './components/viewers/Twin3D'; 
import { VRViewer } from './components/viewers/VRViewer';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { useStore } from './store/useStore';
import { ExportPanel } from './components/panels/ExportPanel';
import { InspectorPanel } from './components/panels/InspectorPanel';
import { AccuracyPanel } from './components/panels/AccuracyPanel';
import { Settings2, Activity, Download } from 'lucide-react'; 
import { LandingPage } from './components/layout/LandingPage';
import { DiffEnginePanel } from './components/panels/DiffEnginePanel';
import { FaultHeatMapPanel } from './components/panels/FaultHeatMapPanel';
import { NLQueryPanel } from './components/panels/NLQueryPanel';

// --- UPGRADED COMPONENT: Enterprise Netlist Table ---
const NetlistTable = () => {
  const { data } = useStore();
  const rawNodes = data?.nodes || data?.connectors || [];
  const rawWires = data?.connections || data?.wires || [];

  return (
    <div className="w-full h-full p-6 overflow-auto bg-[#050505] font-mono text-[11px] text-gray-300 flex flex-col gap-8 pb-20">
      {/* NODES TABLE */}
      <div className="bg-[#0A0A0A] border border-white/10 rounded-lg overflow-hidden shadow-xl">
        <div className="p-3 bg-[#00E5FF]/10 border-b border-[#00E5FF]/20 flex justify-between items-center">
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
      <div className="bg-[#0A0A0A] border border-white/10 rounded-lg overflow-hidden shadow-xl">
        <div className="p-3 bg-green-500/10 border-b border-green-500/20 flex justify-between items-center">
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
                <td className="p-3 text-white">{w.source || w.From_Ref}</td>
                <td className="p-3 text-white">{w.target || w.To_Ref}</td>
                <td className="p-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: (w.wire_color || w.Wire_Color)?.toLowerCase() || '#00E5FF' }} />
                  {w.wire_color || w.Wire_Color || "Default"}
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-[9px] ${(w.confidence || 95) > 90 ? 'bg-green-500/20 text-green-400' : 'bg-orange-500/20 text-orange-400'}`}>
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
  const { appState, setAppState, viewMode, compareMode, faultMode } = useStore();
  const [activeTab, setActiveTab] = useState<'inspector' | 'accuracy' | 'export'>('inspector');

  return (
    <div className="flex h-screen w-full bg-[#050505] text-gray-200 overflow-hidden font-sans selection:bg-[#00f0ff]/30">
      <AnimatePresence mode="wait">
        
        {appState === 'landing' && <LandingPage key="landing" />}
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
                  <div className="absolute top-0 left-0 w-full p-3 z-10 bg-gradient-to-b from-black/80 to-transparent pointer-events-none flex justify-between items-center">
                    <h2 className="font-semibold text-[10px] tracking-[0.2em] text-[#00f0ff] uppercase font-mono">
                      {viewMode === 'netlist' && 'RAW NETLIST DATA'}
                      {viewMode === 'viewer2d' && '2D SCHEMATIC CANVAS'}
                      {viewMode === 'viewer3d' && '3D DIGITAL TWIN'}
                    </h2>
                    {viewMode === 'viewer2d' && <span className="text-[10px] text-gray-500 font-mono tracking-widest">SCROLL: ZOOM | DRAG: PAN</span>}
                    {viewMode === 'viewer3d' && <span className="text-[10px] text-gray-500 font-mono tracking-widest">DRAG: ROTATE | SCROLL: ZOOM</span>}
                  </div>
                  
                  {/* THE TRAFFIC COP */}
                  <div className="flex-1 w-full h-full relative">
                    {viewMode === 'netlist' && <NetlistTable />}
                    {viewMode === 'viewer2d' && <Viewer2D />}
                    {viewMode === 'viewer3d' && <Twin3D />}
                    <div className="z-20">
                      <AnimatePresence>
                        {compareMode && <DiffEnginePanel key="diff" />}
                        {faultMode && <FaultHeatMapPanel key="fault" />}
                      </AnimatePresence>
                    </div>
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
                      </AnimatePresence>
                  </div>
              </div>
            </main>
            <NLQueryPanel />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── VR/AR Viewer (Full-screen overlay — WebXR for Meta Quest) ── */}
      <VRViewer />
    </div>
  );
}

export default App;