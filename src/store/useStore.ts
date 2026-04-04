import { create } from 'zustand';
import { mockHarnessData } from '../mockData'; // Fallback data
import type { HarnessData, DetectedComponent } from '../mockData';
import type { AnalysisResult } from '../api/analyzeApi';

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
  uploadedFile: File | null;
  uploadedImageUrl: string | null;
  detectionResults: DetectedComponent[];
  selectedComponentId: string | null;
  setUploadedFile: (file: File | null) => void;
  setUploadedImageUrl: (url: string | null) => void;
  setDetectionResults: (results: DetectedComponent[]) => void;
  setSelectedComponentId: (id: string | null) => void;
  apiNetlist: AnalysisResult['netlist'];
  isDemoMode: boolean;
  setApiNetlist: (netlist: AnalysisResult['netlist']) => void;
  setIsDemoMode: (val: boolean) => void;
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
  uploadedFile: null,
  uploadedImageUrl: null,
  detectionResults: [],
  selectedComponentId: null,
  setUploadedFile: (file) => set({ uploadedFile: file }),
  setUploadedImageUrl: (url) => set({ uploadedImageUrl: url }),
  setDetectionResults: (results) => set({ detectionResults: results }),
  setSelectedComponentId: (id) => set({ selectedComponentId: id }),
  apiNetlist: [],
  isDemoMode: false,
  setApiNetlist: (netlist) => set({ apiNetlist: netlist }),
  setIsDemoMode: (val) => set({ isDemoMode: val }),
}));