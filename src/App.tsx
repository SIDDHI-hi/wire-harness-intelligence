import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
import { Twin3D } from './components/viewers/Twin3D';
import { DiffEnginePanel } from './components/panels/DiffEnginePanel';
import { NLQueryPanel } from './components/panels/NLQueryPanel';
import { FaultHeatMapPanel } from './components/panels/FaultHeatMapPanel';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { UploadPanel } from './components/panels/UploadPanel';
import { useStore } from './store/useStore';

function App() {
  const { compareMode, faultMode, appState, setAppState } = useStore();
  
  if (window.location.pathname === '/demo') {
    return (
      <div className="flex h-screen w-full bg-dark-900 text-gray-200 items-center justify-center p-4 selection:bg-neon-amber/30 selection:text-neon-amber font-sans">
        <UploadPanel onAnalyze={async (file) => {
          console.log("Analyzing", file);
          // Temporary mock delay for demo purposes
          await new Promise(resolve => setTimeout(resolve, 2000));
          alert(`Analysis completed for ${file.name}!`);
          window.location.href = '/'; 
        }} />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-dark-900 text-gray-200 overflow-hidden relative font-sans selection:bg-neon-amber/30 selection:text-neon-amber">
      <AnimatePresence mode="wait">
        {appState === 'splash' && (
          <SplashScreen key="splash" onComplete={() => setAppState('upload')} />
        )}
      </AnimatePresence>

      {/* Main Shell Layout (Sidebar + Content Area) */}
      {appState !== 'splash' && (
        <div className="flex w-full h-full flex-1 overflow-hidden">
          <Sidebar />
          
          <main className="flex-1 flex overflow-hidden p-4 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-dark-800/40 via-dark-900 to-dark-900 relative">
            <AnimatePresence mode="wait">
              {appState === 'upload' && (
                <motion.div 
                  key="upload"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.5 }}
                  className="w-full h-full flex"
                >
                  <UploadZone />
                </motion.div>
              )}

              {appState === 'dashboard' && (
                <motion.div 
                  key="dashboard"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8 }}
                  className="flex flex-col w-full h-full gap-4 relative"
                >
                  <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 overflow-hidden">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                      className="glass-panel rounded-2xl overflow-hidden relative flex flex-col h-full ring-1 ring-white/5 shadow-2xl"
                    >
                      <div className="absolute top-0 left-0 w-full p-4 z-10 bg-gradient-to-b from-dark-900/90 to-transparent pointer-events-none">
                        <h2 className="font-semibold text-xs tracking-[0.2em] text-neon-amber uppercase font-mono">2D Schematic</h2>
                      </div>
                      <div className="flex-1 relative w-full h-full">
                        <Viewer2D />
                      </div>
                    </motion.div>

                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.3 }}
                      className="glass-panel rounded-2xl overflow-hidden relative flex flex-col h-full ring-1 ring-white/5 shadow-2xl"
                    >
                      <div className="absolute top-0 left-0 w-full p-4 z-10 bg-gradient-to-b from-dark-900/90 to-transparent pointer-events-none flex justify-between">
                        <h2 className="font-semibold text-xs tracking-[0.2em] text-neon-green uppercase font-mono">3D Digital Twin</h2>
                      </div>
                      <div className="flex-1 relative w-full h-full">
                        <Twin3D />
                      </div>
                    </motion.div>
                  </div>

                  <div className="z-20">
                    <AnimatePresence>
                      {compareMode && <DiffEnginePanel key="diff" />}
                      {faultMode && <FaultHeatMapPanel key="fault" />}
                    </AnimatePresence>
                  </div>

                  <NLQueryPanel />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      )}
    </div>
  );
}

export default App;
