export interface WireComponent {
  id: string;
  type: 'wire' | 'connector' | 'splice';
  label: string;
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
}

export interface NetlistEntry {
  from: string;
  to: string;
  wireId: string;
  color?: string;
}

export interface DiagramAnalysis {
  components: WireComponent[];
  netlist: NetlistEntry[];
  imageUrl: string;
  processedAt: string;
}

export interface PipelineStage {
  name: string;
  status: 'pending' | 'running' | 'done' | 'error';
  duration?: number;
}
