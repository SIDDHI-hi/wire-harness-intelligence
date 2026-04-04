import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
// Removed Twin3D import
import { DiffEnginePanel } from './components/panels/DiffEnginePanel';
import { NLQueryPanel } from './components/panels/NLQueryPanel';
import { FaultHeatMapPanel } from './components/panels/FaultHeatMapPanel';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { useStore } from './store/useStore';
import { ExportPanel } from './components/panels/ExportPanel';
import { VerificationPanel } from './components/panels/VerificationPanel';

function App() {
  const { compareMode, faultMode, appState, setAppState } = useStore();

  return (
    <div className="flex h-screen w-full bg-dark-900 text-gray-200 overflow-hidden relative font-sans selection:bg-neon-amber/30 selection:text-neon-amber">
      <AnimatePresence mode="wait">
        {appState === 'splash' && (
          <SplashScreen key="splash" onComplete={() => setAppState('upload')} />
        )}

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
            <main className="flex-1 flex p-4 overflow-hidden">
              <UploadZone />
            </main>
          </motion.div>
        )}

        {appState === 'dashboard' && (
          <motion.div 
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="flex w-full h-full"
          >
            <Sidebar />
            
            <main className="flex-1 flex flex-col p-4 gap-4 overflow-hidden relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-dark-800/40 via-dark-900 to-dark-900">
              
              {/* CHANGED TO 3-COLUMN GRID */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-hidden">
                
                {/* 2D VIEWER (Takes up 2/3 of the width) */}
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="lg:col-span-2 glass-panel rounded-2xl overflow-hidden relative flex flex-col h-full ring-1 ring-white/5 shadow-2xl"
                >
                  <div className="absolute top-0 left-0 w-full p-4 z-10 bg-gradient-to-b from-dark-900/90 to-transparent pointer-events-none">
                    <h2 className="font-semibold text-xs tracking-[0.2em] text-neon-amber uppercase font-mono">2D Schematic</h2>
                  </div>
                  <div className="flex-1 relative w-full h-full">
                    <Viewer2D />
                  </div>
                </motion.div>

                {/* ACTION COLUMN (Takes up 1/3 of the width, stacked vertically) */}
                <div className="flex flex-col gap-4 overflow-hidden h-full">
                  
                  {/* VERIFICATION PANEL (Fills available space) */}
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                    className="flex-1 glass-panel rounded-2xl overflow-hidden relative flex flex-col ring-1 ring-white/5 shadow-2xl"
                  >
                    <VerificationPanel />
                  </motion.div>

                  {/* EXPORT PANEL (Fixed height at the bottom) */}
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="h-[300px] shrink-0 glass-panel rounded-2xl overflow-hidden relative flex flex-col ring-1 ring-white/5 shadow-2xl"
                  >
                    <div className="absolute top-0 left-0 w-full p-4 z-10 bg-gradient-to-b from-dark-900/90 to-transparent pointer-events-none flex justify-between">
                      <h2 className="font-semibold text-xs tracking-[0.2em] text-[#00f0ff] uppercase font-mono">Export Netlist</h2>
                    </div>
                    <div className="flex-1 relative w-full h-full">
                      <ExportPanel />
                    </div>
                  </motion.div>

                </div>
              </div>

              <div className="z-20">
                <AnimatePresence>
                  {compareMode && <DiffEnginePanel key="diff" />}
                  {faultMode && <FaultHeatMapPanel key="fault" />}
                </AnimatePresence>
              </div>

              <NLQueryPanel />
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;