// ===================================================================
// mockData.ts — Type definitions and comprehensive mock data
// Used for offline development and as fallback when backend is unavailable
// ===================================================================

// ── Pipeline Netlist Row (matches backend schema exactly) ──
export interface NetlistRow {
  Wire_ID: string;
  From_Ref: string | null;
  From_Pin: string | null;
  To_Ref: string | null;
  To_Pin: string | null;
  Wire_Color: string | null;
  Wire_Gauge: string | null;
  Splice_Ref: string | null;
  confidence: number;
}

// ── Viewer Data Types ──
export interface Wire {
  id: string;
  source: string;
  target: string;
  color: string;
  label: string;
  voltage: string;
  diff_state?: DiffState;
}

export interface Connector {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  diff_state?: DiffState;
  risk_score?: RiskScore;
}

export type DiffState = 'added' | 'removed' | 'modified' | 'unchanged';
export type RiskScore = 'high' | 'medium' | 'low';

export type ProcessingPhase = 'idle' | 'uploading' | 'phase1' | 'phase2' | 'phase3' | 'phase4' | 'phase5' | 'complete' | 'error';

export interface HarnessData {
  connectors: Connector[];
  wires: Wire[];
  diff_state: Record<string, DiffState>;
  risk_score: Record<string, RiskScore>;
}

// ── Full API Response ──
export interface DiagramResponse {
  job_id: string;
  status: string;
  netlist: NetlistRow[];
  connectors: Connector[];
  wires: Wire[];
  component_count: number;
  wire_count: number;
  processing_time_ms: number;
  diff_state: Record<string, DiffState>;
  risk_score: Record<string, RiskScore>;
}

// ── NL Query Response ──
export interface QueryResponse {
  answer: string;
  highlight_ids: string[];
}

// ===================================================================
// COMPREHENSIVE MOCK DATA — Realistic automotive wire harness
// ===================================================================

export const mockNetlistData: NetlistRow[] = [
  { Wire_ID: "W-001", From_Ref: "X1-ECU", From_Pin: "Pin-1", To_Ref: "X4-SENS", To_Pin: "Pin-3", Wire_Color: "RED", Wire_Gauge: "0.5mm²", Splice_Ref: null, confidence: 0.94 },
  { Wire_ID: "W-002", From_Ref: "X1-ECU", From_Pin: "Pin-2", To_Ref: "X7-PWR", To_Pin: "Pin-1", Wire_Color: "RED", Wire_Gauge: "2.5mm²", Splice_Ref: null, confidence: 0.91 },
  { Wire_ID: "W-003", From_Ref: "X1-ECU", From_Pin: "Pin-5", To_Ref: "X12-GND-A", To_Pin: "Pin-1", Wire_Color: "BLK", Wire_Gauge: "1.5mm²", Splice_Ref: "SP-01", confidence: 0.88 },
  { Wire_ID: "W-004", From_Ref: "X1-ECU", From_Pin: "Pin-6", To_Ref: "X13-GND-B", To_Pin: "Pin-1", Wire_Color: "BLK", Wire_Gauge: "1.5mm²", Splice_Ref: "SP-02", confidence: 0.85 },
  { Wire_ID: "W-005", From_Ref: "F1-FUSE", From_Pin: "Pin-1", To_Ref: "X7-PWR", To_Pin: "Pin-2", Wire_Color: "RED", Wire_Gauge: "2.5mm²", Splice_Ref: null, confidence: 0.92 },
  { Wire_ID: "W-006", From_Ref: "X4-SENS", From_Pin: "Pin-1", To_Ref: "X9-BCM", To_Pin: "Pin-4", Wire_Color: "BLU", Wire_Gauge: "0.35mm²", Splice_Ref: null, confidence: 0.87 },
  { Wire_ID: "W-007", From_Ref: "X1-ECU", From_Pin: "Pin-3", To_Ref: "F1-FUSE", To_Pin: "Pin-2", Wire_Color: "YEL", Wire_Gauge: "0.75mm²", Splice_Ref: null, confidence: 0.83 },
  { Wire_ID: "W-008", From_Ref: "X9-BCM", From_Pin: "Pin-2", To_Ref: "X13-GND-B", To_Pin: "Pin-2", Wire_Color: "GRN", Wire_Gauge: "0.5mm²", Splice_Ref: null, confidence: 0.79 },
  { Wire_ID: "W-009", From_Ref: "X7-PWR", From_Pin: "Pin-3", To_Ref: "X9-BCM", To_Pin: "Pin-1", Wire_Color: "ORG", Wire_Gauge: "1.0mm²", Splice_Ref: "SP-01", confidence: 0.76 },
  { Wire_ID: "W-010", From_Ref: "F1-FUSE", From_Pin: "Pin-3", To_Ref: "X4-SENS", To_Pin: "Pin-2", Wire_Color: "WHT", Wire_Gauge: "0.5mm²", Splice_Ref: null, confidence: 0.72 },
];

export const mockHarnessData: HarnessData = {
  connectors: [
    { id: 'C-0', type: 'Connector', x: 100, y: 150, width: 80, height: 40, label: 'X1-ECU', diff_state: 'unchanged', risk_score: 'low' },
    { id: 'C-1', type: 'Connector', x: 400, y: 80, width: 60, height: 40, label: 'X4-SENS', diff_state: 'modified', risk_score: 'medium' },
    { id: 'C-2', type: 'Connector', x: 500, y: 200, width: 70, height: 45, label: 'X7-PWR', diff_state: 'unchanged', risk_score: 'low' },
    { id: 'C-3', type: 'Ground', x: 120, y: 340, width: 35, height: 35, label: 'X12-GND-A', diff_state: 'added', risk_score: 'high' },
    { id: 'C-4', type: 'Ground', x: 480, y: 340, width: 35, height: 35, label: 'X13-GND-B', diff_state: 'added', risk_score: 'high' },
    { id: 'C-5', type: 'Connector', x: 280, y: 100, width: 55, height: 35, label: 'F1-FUSE', diff_state: 'unchanged', risk_score: 'low' },
    { id: 'C-6', type: 'Connector', x: 420, y: 260, width: 65, height: 40, label: 'X9-BCM', diff_state: 'modified', risk_score: 'medium' },
    { id: 'S-0', type: 'Splice', x: 230, y: 240, width: 20, height: 20, label: 'SP-01', diff_state: 'unchanged', risk_score: 'medium' },
    { id: 'S-1', type: 'Splice', x: 360, y: 200, width: 20, height: 20, label: 'SP-02', diff_state: 'unchanged', risk_score: 'medium' },
  ],
  wires: [
    { id: 'W-001', source: 'C-0', target: 'C-1', color: '#ef4444', label: 'RED 0.5mm²', voltage: '5V', diff_state: 'unchanged' },
    { id: 'W-002', source: 'C-0', target: 'C-2', color: '#ef4444', label: 'RED 2.5mm²', voltage: '12V', diff_state: 'unchanged' },
    { id: 'W-003', source: 'C-0', target: 'C-3', color: '#374151', label: 'BLK 1.5mm²', voltage: '0V', diff_state: 'added' },
    { id: 'W-004', source: 'C-0', target: 'C-4', color: '#374151', label: 'BLK 1.5mm²', voltage: '0V', diff_state: 'added' },
    { id: 'W-005', source: 'C-5', target: 'C-2', color: '#ef4444', label: 'RED 2.5mm²', voltage: '12V', diff_state: 'unchanged' },
    { id: 'W-006', source: 'C-1', target: 'C-6', color: '#3b82f6', label: 'BLU 0.35mm²', voltage: '5V', diff_state: 'modified' },
    { id: 'W-007', source: 'C-0', target: 'C-5', color: '#eab308', label: 'YEL 0.75mm²', voltage: '5V', diff_state: 'unchanged' },
    { id: 'W-008', source: 'C-6', target: 'C-4', color: '#22c55e', label: 'GRN 0.5mm²', voltage: '5V', diff_state: 'modified' },
    { id: 'W-009', source: 'C-2', target: 'C-6', color: '#f97316', label: 'ORG 1.0mm²', voltage: '12V', diff_state: 'added' },
    { id: 'W-010', source: 'C-5', target: 'C-1', color: '#d1d5db', label: 'WHT 0.5mm²', voltage: '5V', diff_state: 'unchanged' },
  ],
  diff_state: {
    'C-0': 'unchanged', 'C-1': 'modified', 'C-2': 'unchanged', 'C-3': 'added', 'C-4': 'added',
    'C-5': 'unchanged', 'C-6': 'modified', 'S-0': 'unchanged', 'S-1': 'unchanged',
    'W-001': 'unchanged', 'W-002': 'unchanged', 'W-003': 'added', 'W-004': 'added',
    'W-005': 'unchanged', 'W-006': 'modified', 'W-007': 'unchanged', 'W-008': 'modified',
    'W-009': 'added', 'W-010': 'unchanged',
  },
  risk_score: {
    'C-0': 'low', 'C-1': 'medium', 'C-2': 'low', 'C-3': 'high', 'C-4': 'high',
    'C-5': 'low', 'C-6': 'medium', 'S-0': 'medium', 'S-1': 'medium',
  },
};
