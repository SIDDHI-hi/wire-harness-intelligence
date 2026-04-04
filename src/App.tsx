import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { Viewer2D } from './components/viewers/Viewer2D';
import { Twin3D } from './components/viewers/Twin3D';
import { DiffEnginePanel } from './components/panels/DiffEnginePanel';
import { FaultHeatMapPanel } from './components/panels/FaultHeatMapPanel';
import { SplashScreen } from './components/layout/SplashScreen';
import { UploadZone } from './components/layout/UploadZone';
import { PipelineProgress } from './components/panels/PipelineProgress';
import InspectorPanel from './components/panels/InspectorPanel';
import { useStore } from './store/useStore';

function App() {
  const { compareMode, faultMode, appState, setAppState, isDemoMode } = useStore();
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (appState === 'dashboard') {
      console.log('isDemoMode:', isDemoMode);
      setShowBanner(true);
      const timer = setTimeout(() => setShowBanner(false), 6000);
      return () => clearTimeout(timer);
    }
  }, [appState, isDemoMode]);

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

        {appState === 'analyzing' && (
          <motion.div 
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.8 }}
            className="flex w-full h-full"
          >
            <PipelineProgress isRunning={true} onComplete={() => setAppState('dashboard')} />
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
            <div className="flex-1 flex w-full h-full gap-4 p-4 overflow-hidden relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-dark-800/40 via-dark-900 to-dark-900">
              <div className="flex-1 h-full">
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
              </div>
              
              <div className="flex-1 flex flex-col gap-4 h-full">
                <div className="flex-[3]">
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
                
                <div className="flex-[2] overflow-hidden">
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="h-full"
                  >
                    <InspectorPanel />
                  </motion.div>
                </div>
              </div>

              <div className="fixed inset-0 pointer-events-none z-20">
                <AnimatePresence>
                  {compareMode && <DiffEnginePanel key="diff" />}
                  {faultMode && <FaultHeatMapPanel key="fault" />}
                </AnimatePresence>
              </div>

              <AnimatePresence>
                {showBanner && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.3 }}
                    className={`fixed bottom-4 right-4 z-50 glass-panel font-mono text-xs px-3 py-1 rounded-lg border ${
                      isDemoMode 
                        ? 'text-neon-amber border-neon-amber/30' 
                        : 'text-neon-green border-neon-green/30'
                    }`}
                  >
                    {isDemoMode ? '⚡ Demo Mode — Backend offline' : '✅ Live API — Backend connected'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
