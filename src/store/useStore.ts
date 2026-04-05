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
  
  viewMode: 'netlist' | 'viewer2d' | 'viewer3d';
  setViewMode: (mode: 'netlist' | 'viewer2d' | 'viewer3d') => void;

  // ── Harness Data (2D/3D viewers) ──
  data: HarnessData | any;
  setData: (newData: HarnessData | any) => void;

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

  selectedItem: any | null;
  setSelectedItem: (item: any | null) => void;
  updateNodePosition: (id: string, x: number, y: number) => void;
  updateNodePosition3D: (id: string, x: number, y: number, z: number) => void;

  // --- DATABASE & SESSION ACTIONS ---
  projects: any[];
  fetchProjects: () => Promise<void>;
  saveCurrentProject: (name?: string) => Promise<void>;
  resetSession: () => void;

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

export const useStore = create<AppState>((set, get) => ({
  // Navigation
  appState: 'landing',
  setAppState: (state) => set({ appState: state }),
  activePanel: 'viewer',
  setActivePanel: (panel) => set({ activePanel: panel }),
  viewMode: 'netlist',
  setViewMode: (mode) => set({ viewMode: mode }),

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

  selectedItem: null,
  setSelectedItem: (item) => set({ selectedItem: item }),
  updateNodePosition: (id, x, y) => set((state) => {
    if (state.data?.connectors) {
      const updated = state.data.connectors.map((c: any) => 
        c.id === id ? { ...c, x, y } : c
      );
      return { data: { ...state.data, connectors: updated } };
    }
    if (state.data?.nodes) {
      const updated = state.data.nodes.map((n: any) => 
        n.id === id ? { ...n, x, y } : n
      );
      return { data: { ...state.data, nodes: updated } };
    }
    return state;
  }),
  updateNodePosition3D: (id, x, y, z) => set((state) => {
    let newData = { ...state.data };
    if (newData?.connectors) {
      newData.connectors = newData.connectors.map((c: any) => 
        c.id === id ? { ...c, x, y, z, coordinates_3d: { x, y, z } } : c
      );
    }
    if (newData?.nodes) {
      newData.nodes = newData.nodes.map((n: any) => 
        n.id === id ? { ...n, x, y, z, coordinates_3d: { x, y, z } } : n
      );
    }
    return { data: newData };
  }),

  // Database actions
  projects: [],
  fetchProjects: async () => {
    try {
      const res = await fetch('http://localhost:8000/api/projects');
      const projects = await res.json();
      set({ projects });
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    }
  },
  saveCurrentProject: async (name) => {
    const { data } = get();
    if (!data) return;
    try {
      const res = await fetch('http://localhost:8000/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || `Project_${new Date().getTime()}`,
          data: data
        }),
      });
      if (res.ok) {
        get().fetchProjects();
      }
    } catch (err) {
      console.error("Failed to save project:", err);
    }
  },
  resetSession: () => set({
    appState: 'upload',
    viewMode: 'netlist',
    data: mockHarnessData,
    selectedItem: null
  }),

  // Mode Toggles
  compareMode: false,
  toggleCompareMode: () => set((state) => ({ compareMode: !state.compareMode, faultMode: false })),
  faultMode: false,
  toggleFaultMode: () => set((state) => ({ faultMode: !state.faultMode, compareMode: false })),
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