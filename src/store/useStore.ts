import { create } from 'zustand';
import { mockHarnessData } from '../mockData'; // Fallback data
import type { HarnessData } from '../mockData';

interface AppState {
  appState: 'splash' | 'upload' | 'dashboard';
  setAppState: (state: 'splash' | 'upload' | 'dashboard') => void;
  
  // --- NEW VIEW STATE FOR 3D / NETLIST ---
  viewMode: 'netlist' | 'viewer2d' | 'viewer3d';
  setViewMode: (mode: 'netlist' | 'viewer2d' | 'viewer3d') => void;
  
  selectedItem: any | null;
  setSelectedItem: (item: any | null) => void;
  
  updateNodePosition: (id: string, x: number, y: number) => void;
  
  // --- NEW: 3D Dragging State ---
  updateNodePosition3D: (id: string, x: number, y: number, z: number) => void;
  
  data: HarnessData | any; 
  setData: (newData: HarnessData | any) => void; 
  
  // --- DATABASE & SESSION ACTIONS ---
  projects: any[];
  fetchProjects: () => Promise<void>;
  saveCurrentProject: (name?: string) => Promise<void>;
  resetSession: () => void;

  compareMode: boolean;
  toggleCompareMode: () => void;
  
  faultMode: boolean;
  toggleFaultMode: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  appState: 'splash',
  setAppState: (state) => set({ appState: state }),
  
  // Default to the Netlist view when entering the dashboard
  viewMode: 'netlist',
  setViewMode: (mode) => set({ viewMode: mode }),
  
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

  // --- NEW: Handle saving 3D coordinates when dragging finishes ---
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

  data: mockHarnessData, 
  setData: (newData) => set({ data: newData }),

  // --- DATABASE IMPLEMENTATIONS ---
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
    viewMode: 'netlist', // Reset the view mode when starting over
    data: null,
    selectedItem: null
  }),

  compareMode: false,
  toggleCompareMode: () => set((state) => ({ compareMode: !state.compareMode, faultMode: false })),
  
  faultMode: false,
  toggleFaultMode: () => set((state) => ({ faultMode: !state.faultMode, compareMode: false })),
}));