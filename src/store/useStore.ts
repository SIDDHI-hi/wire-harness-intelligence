import { create } from 'zustand';
import { mockHarnessData, mockNetlistData } from '../mockData';
import type { HarnessData, NetlistRow, ProcessingPhase } from '../mockData';
import type { GenerationStats } from '../utils/glbGenerator';

interface AppState {
  // ── Navigation ──
  appState: 'landing' | 'splash' | 'upload' | 'dashboard';
  setAppState: (state: 'landing' | 'splash' | 'upload' | 'dashboard') => void;
  activePanel: 'viewer' | 'netlist' | 'ar';
  setActivePanel: (panel: 'viewer' | 'netlist' | 'ar') => void;

  // ── Harness Data (2D/3D viewers) ──
  data: HarnessData;
  setData: (newData: HarnessData) => void;

  // ── Netlist Data (table) ──
  netlistRows: NetlistRow[];
  setNetlistRows: (rows: NetlistRow[]) => void;

  // ── Pipeline Processing ──
  processingPhase: ProcessingPhase;
  setProcessingPhase: (phase: ProcessingPhase) => void;
  jobId: string | null;
  setJobId: (id: string | null) => void;
  processingTimeMs: number;
  setProcessingTimeMs: (ms: number) => void;

  // ── GLB 3D Model ──
  glbBlobUrl: string | null;
  setGlbBlobUrl: (url: string | null) => void;
  glbBlob: Blob | null;
  setGlbBlob: (blob: Blob | null) => void;
  glbStats: GenerationStats | null;
  setGlbStats: (stats: GenerationStats | null) => void;
  isGeneratingGLB: boolean;
  setIsGeneratingGLB: (generating: boolean) => void;

  // ── Mode Toggles ──
  compareMode: boolean;
  toggleCompareMode: () => void;
  faultMode: boolean;
  toggleFaultMode: () => void;
  showNetlist: boolean;
  toggleNetlist: () => void;
  showAR: boolean;
  toggleAR: () => void;

  // ── NL Query ──
  pulsingIds: string[];
  setPulsingIds: (ids: string[]) => void;
  queryAnswer: string | null;
  setQueryAnswer: (answer: string | null) => void;

  // ── Error ──
  error: string | null;
  setError: (err: string | null) => void;
}

export const useStore = create<AppState>((set) => ({
  // Navigation
  appState: 'landing',
  setAppState: (state) => set({ appState: state }),
  activePanel: 'viewer',
  setActivePanel: (panel) => set({ activePanel: panel }),

  // Harness Data
  data: mockHarnessData,
  setData: (newData) => set({ data: newData }),

  // Netlist
  netlistRows: mockNetlistData,
  setNetlistRows: (rows) => set({ netlistRows: rows }),

  // Processing
  processingPhase: 'idle',
  setProcessingPhase: (phase) => set({ processingPhase: phase }),
  jobId: null,
  setJobId: (id) => set({ jobId: id }),
  processingTimeMs: 0,
  setProcessingTimeMs: (ms) => set({ processingTimeMs: ms }),

  // GLB 3D Model
  glbBlobUrl: null,
  setGlbBlobUrl: (url) => set({ glbBlobUrl: url }),
  glbBlob: null,
  setGlbBlob: (blob) => set({ glbBlob: blob }),
  glbStats: null,
  setGlbStats: (stats) => set({ glbStats: stats }),
  isGeneratingGLB: false,
  setIsGeneratingGLB: (generating) => set({ isGeneratingGLB: generating }),

  // Mode Toggles
  compareMode: false,
  toggleCompareMode: () => set((state) => ({
    compareMode: !state.compareMode,
    faultMode: false,
  })),
  faultMode: false,
  toggleFaultMode: () => set((state) => ({
    faultMode: !state.faultMode,
    compareMode: false,
  })),
  showNetlist: false,
  toggleNetlist: () => set((state) => ({ showNetlist: !state.showNetlist })),
  showAR: false,
  toggleAR: () => set((state) => ({ showAR: !state.showAR })),

  // NL Query
  pulsingIds: [],
  setPulsingIds: (ids) => set({ pulsingIds: ids }),
  queryAnswer: null,
  setQueryAnswer: (answer) => set({ queryAnswer: answer }),

  // Error
  error: null,
  setError: (err) => set({ error: err }),
}));