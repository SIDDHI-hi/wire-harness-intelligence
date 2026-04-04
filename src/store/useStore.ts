import { create } from 'zustand';
import { mockHarnessData } from '../mockData'; // Fallback data
import type { HarnessData } from '../mockData';

interface AppState {
  selectedFile: File | null;
  previewUrl: string | null;
  setSelectedFile: (file: File | null, url: string | null) => void;
  appState: 'splash' | 'upload' | 'analyzing' | 'dashboard';
  setAppState: (state: 'splash' | 'upload' | 'analyzing' | 'dashboard') => void;
  data: HarnessData;
  setData: (newData: HarnessData) => void; 
  compareMode: boolean;
  toggleCompareMode: () => void;
  faultMode: boolean;
  toggleFaultMode: () => void;
  pulsingIds: string[];
  setPulsingIds: (ids: string[]) => void;
}

export const useStore = create<AppState>((set) => ({
  selectedFile: null,
  previewUrl: null,
  setSelectedFile: (file, url) => set({ selectedFile: file, previewUrl: url }),
  appState: 'splash',
  setAppState: (state) => set({ appState: state }),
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