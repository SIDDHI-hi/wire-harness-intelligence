import { create } from 'zustand';
import { mockHarnessData } from '../mockData'; // Fallback data
import type { HarnessData } from '../mockData';

// Interface for the AI Predictions
export interface Prediction {
  id: string;
  risk_percentage: number;
  reason: string;
  severity: 'high' | 'medium' | 'low';
}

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

  // --- AI PREDICTION STATE ---
  aiPredictions: Prediction[];
  isPredicting: boolean;
  analyzeTopology: () => Promise<void>;

  // --- NATURAL LANGUAGE QUERY STATE ---
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  highlightedNodes: string[];
  clearHighlights: () => void;
  executeNaturalQuery: (query: string) => Promise<void>;
  
  // --- ADDED MISSING TYPES TO CLEAR TS ERRORS ---
  searchResponse: string | null;
  highlightedPath: string[];
}

export const useStore = create<AppState>((set, get) => ({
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

  // --- AI PREDICTION IMPLEMENTATION ---
  aiPredictions: [],
  isPredicting: false,
  
  analyzeTopology: async () => {
    const { data } = get(); 
    if (!data || (!data.connectors && !data.nodes)) return;

    set({ isPredicting: true, aiPredictions: [] });
    
    try {
      const response = await fetch('http://127.0.0.1:8000/api/predict-faults', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (!response.ok) throw new Error('Failed to fetch predictions');
      
      const result = await response.json();
      set({ aiPredictions: result.predictions, isPredicting: false });
    } catch (error) {
      console.error("AI Prediction failed:", error);
      set({ isPredicting: false });
    }
  },

  // --- INITIALIZE MISSING STATE VARIABLES ---
  searchResponse: null,
  highlightedPath: [],

  // --- NATURAL LANGUAGE QUERY IMPLEMENTATION ---
  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),
  highlightedNodes: [],
  
  // Ensure we clear out the text response and path when clearing highlights
  clearHighlights: () => set({ 
    highlightedNodes: [], 
    searchQuery: '', 
    searchResponse: null,
    highlightedPath: [] 
  }),

  executeNaturalQuery: async (query) => {
    const { data } = get();
    if (!data || !query.trim()) return;

    set({ searchQuery: query }); 
    
    try {
      const response = await fetch('http://127.0.0.1:8000/api/query-nodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, netlist: data })
      });
      
      if (!response.ok) throw new Error('Query failed');
      
      const result = await response.json();
      
      // Update state with both the glowing nodes AND the text readout
      set({ 
        highlightedNodes: result.target_ids || [],
        searchResponse: result.message || null
      });
      
    } catch (error) {
      console.error("Natural query failed:", error);
    }
  }
}));