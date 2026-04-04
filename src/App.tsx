// ===================================================================
// App.tsx — Main Application Shell
// Integrates all views: 2D/3D Viewers, Netlist Table, AR Viewer,
// Processing Pipeline, Diff Engine, Fault Heat Map, NL Query
// ===================================================================
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
import { Twin3D } from './components/viewers/Twin3D';
import { VRViewer } from './components/viewers/VRViewer';
import { DiffEnginePanel } from './components/panels/DiffEnginePanel';
import { NLQueryPanel } from './components/panels/NLQueryPanel';
import { FaultHeatMapPanel } from './components/panels/FaultHeatMapPanel';
import { NetlistTable } from './components/panels/NetlistTable';
import { ExportButtons } from './components/panels/ExportButtons';
import { LandingPage } from './components/layout/LandingPage';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { useStore } from './store/useStore';

function App() {
  const { 
    compareMode, faultMode, appState, setAppState,
    showNetlist, netlistRows, processingTimeMs,
  } = useStore();

  return (
    <div className="flex h-screen w-full bg-dark-900 text-gray-200 overflow-hidden relative font-sans selection:bg-neon-amber/30 selection:text-neon-amber">
      <AnimatePresence mode="wait">
        {/* ══════════════════════════════════════════════ */}
        {/*  LANDING PAGE                                 */}
        {/* ══════════════════════════════════════════════ */}
        {appState === 'landing' && (
          <LandingPage key="landing" />
        )}

        {/* ══════════════════════════════════════════════ */}
        {/*  SPLASH SCREEN                                */}
        {/* ══════════════════════════════════════════════ */}
        {appState === 'splash' && (
          <SplashScreen key="splash" onComplete={() => setAppState('upload')} />
        )}

        {/* ══════════════════════════════════════════════ */}
        {/*  UPLOAD SCREEN                                */}
        {/* ══════════════════════════════════════════════ */}
        {appState === 'upload' && (
          <motion.div 
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8 }}
            className="flex w-full h-full"
          >
            <Sidebar />
            <main className="flex-1 flex p-0 overflow-hidden">
              <UploadZone />
            </main>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════ */}
        {/*  MAIN DASHBOARD                               */}
        {/* ══════════════════════════════════════════════ */}
        {appState === 'dashboard' && (
          <motion.div 
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="flex w-full h-full"
          >
            <Sidebar />
            
            <main className="flex-1 flex flex-col overflow-hidden relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-dark-800/40 via-dark-900 to-dark-900">
              
              {/* ── Top Bar: Stats & Export ── */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-dark-900/60 backdrop-blur-sm shrink-0"
              >
                <div className="flex items-center gap-6">
                  {/* Stats chips */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neon-amber/[0.06] border border-neon-amber/15 rounded-lg">
                      <span className="text-neon-amber font-mono text-xs font-bold">{netlistRows.length}</span>
                      <span className="text-[9px] text-gray-500 uppercase tracking-widest">Wires</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/[0.06] border border-emerald-500/15 rounded-lg">
                      <span className="text-emerald-400 font-mono text-xs font-bold">
                        {new Set([...netlistRows.map(r => r.From_Ref), ...netlistRows.map(r => r.To_Ref)].filter(Boolean)).size}
                      </span>
                      <span className="text-[9px] text-gray-500 uppercase tracking-widest">Connectors</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/[0.06] border border-cyan-500/15 rounded-lg">
                      <span className="text-cyan-400 font-mono text-xs font-bold">
                        {processingTimeMs.toFixed(0)}ms
                      </span>
                      <span className="text-[9px] text-gray-500 uppercase tracking-widest">Pipeline</span>
                    </div>
                  </div>
                </div>

                <ExportButtons />
              </motion.div>

              {/* ── Main Content Area ── */}
              <div className="flex-1 p-4 overflow-hidden relative">
                <AnimatePresence mode="wait">
                  {/* ── Netlist Table View ── */}
                  {showNetlist ? (
                    <motion.div
                      key="netlist"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.4 }}
                      className="h-full"
                    >
                      <NetlistTable />
                    </motion.div>
                  ) : (
                    /* ── 2D / 3D Split View ── */
                    <motion.div
                      key="viewers"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full"
                    >
                      {/* 2D Schematic Viewer */}
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="glass-panel rounded-2xl overflow-hidden relative flex flex-col h-full ring-1 ring-white/5 shadow-2xl"
                      >
                        <div className="absolute top-0 left-0 w-full p-4 z-10 bg-gradient-to-b from-dark-900/90 to-transparent pointer-events-none">
                          <h2 className="font-semibold text-xs tracking-[0.2em] text-neon-amber uppercase font-mono">
                            2D Schematic
                          </h2>
                        </div>
                        <div className="flex-1 relative w-full h-full">
                          <Viewer2D />
                        </div>
                      </motion.div>

                      {/* 3D Digital Twin Viewer */}
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="glass-panel rounded-2xl overflow-hidden relative flex flex-col h-full ring-1 ring-white/5 shadow-2xl"
                      >
                        <div className="absolute top-0 left-0 w-full p-4 z-10 bg-gradient-to-b from-dark-900/90 to-transparent pointer-events-none flex justify-between">
                          <h2 className="font-semibold text-xs tracking-[0.2em] text-neon-green uppercase font-mono">
                            3D Digital Twin
                          </h2>
                        </div>
                        <div className="flex-1 relative w-full h-full">
                          <Twin3D />
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* ── Overlay Panels ── */}
                <div className="z-20">
                  <AnimatePresence>
                    {compareMode && <DiffEnginePanel key="diff" />}
                    {faultMode && <FaultHeatMapPanel key="fault" />}
                  </AnimatePresence>
                </div>

                {/* ── NL Query Bar ── */}
                <NLQueryPanel />
              </div>
            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── VR/AR Viewer (Full-screen overlay — WebXR for Meta Quest) ── */}
      <VRViewer />
    </div>
  );
}

export default App;
