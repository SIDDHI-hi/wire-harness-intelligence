import { create } from 'zustand';
import { mockHarnessData } from '../mockData'; // Fallback data
import type { HarnessData } from '../mockData';

interface AppState {
  appState: 'splash' | 'upload' | 'dashboard';
  setAppState: (state: 'splash' | 'upload' | 'dashboard') => void;
  
  // Hackathon tip: Allow 'any' so raw AI JSON doesn't crash your TS build
  data: HarnessData | any; 
  setData: (newData: HarnessData | any) => void; 
  
  compareMode: boolean;
  toggleCompareMode: () => void;
  
  faultMode: boolean;
  toggleFaultMode: () => void;
  
  pulsingIds: string[];
  setPulsingIds: (ids: string[]) => void;
}

export const useStore = create<AppState>((set) => ({
  appState: 'splash',
  setAppState: (state) => set({ appState: state }),
  
  // Initializes with mock data, but will be overwritten by Claude's JSON
  data: mockHarnessData, 
  setData: (newData) => set({ data: newData }),
  
  compareMode: false,
  toggleCompareMode: () => set((state) => ({ 
    compareMode: !state.compareMode, 
    faultMode: false 
  })),
  
  faultMode: false,
  toggleFaultMode: () => set((state) => ({ 
    faultMode: !state.faultMode, 
    compareMode: false 
  })),
  
  pulsingIds: [],
  setPulsingIds: (ids) => set({ pulsingIds: ids }),
}));