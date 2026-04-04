import { create } from 'zustand';
import { mockHarnessData } from '../mockData'; // Fallback data
import type { HarnessData } from '../mockData';

interface AppState {
  appState: 'splash' | 'upload' | 'dashboard';
  setAppState: (state: 'splash' | 'upload' | 'dashboard') => void;
  
  selectedItem: any | null;
  setSelectedItem: (item: any | null) => void;
  
  updateNodePosition: (id: string, x: number, y: number) => void;
  
  data: HarnessData | any; 
  setData: (newData: HarnessData | any) => void; 
  
  compareMode: boolean;
  toggleCompareMode: () => void;
  
  faultMode: boolean;
  toggleFaultMode: () => void;
}

export const useStore = create<AppState>((set) => ({
  appState: 'splash',
  setAppState: (state) => set({ appState: state }),
  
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

  data: mockHarnessData, 
  setData: (newData) => set({ data: newData }),
  
  compareMode: false,
  toggleCompareMode: () => set((state) => ({ compareMode: !state.compareMode, faultMode: false })),
  
  faultMode: false,
  toggleFaultMode: () => set((state) => ({ faultMode: !state.faultMode, compareMode: false })),
}));