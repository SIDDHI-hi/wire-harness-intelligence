

export interface Wire {
  id: string;
  source: string;
  target: string;
  label: string;
  voltage: string;
}
export interface Connector {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}
export type DiffState = 'added' | 'removed' | 'modified' | 'unchanged';
export type RiskScore = 'high' | 'medium' | 'low';
export interface HarnessData {
  connectors: Connector[];
  wires: Wire[];
  diff_state: Record<string, DiffState>;
  risk_score: Record<string, RiskScore>;
}
export const mockHarnessData: HarnessData = {
  connectors: [
    { id: 'C1', x: 100, y: 150, width: 80, height: 40, label: 'Main ECU' },
    { id: 'C2', x: 400, y: 100, width: 60, height: 60, label: 'Sensor A' },
    { id: 'C3', x: 400, y: 250, width: 60, height: 60, label: 'Sensor B' },
    { id: 'C4', x: 700, y: 180, width: 100, height: 50, label: 'Power Dist' },
  ],
  wires: [
    { id: 'W1', source: 'C1', target: 'C2', label: 'CAN_H', voltage: '5V' },
    { id: 'W2', source: 'C1', target: 'C3', label: 'CAN_L', voltage: '5V' },
    { id: 'W3', source: 'C2', target: 'C4', label: 'PWR_12V', voltage: '12V' },
    { id: 'W4', source: 'C3', target: 'C4', label: 'GND', voltage: '0V' },
  ],
  diff_state: {
    'C1': 'unchanged', 'C2': 'added', 'C3': 'modified', 'C4': 'unchanged',
    'W1': 'added', 'W2': 'modified', 'W3': 'removed', 'W4': 'unchanged',
  },
  risk_score: {
    'C1': 'low', 'C2': 'medium', 'C3': 'low', 'C4': 'high',
    'W1': 'low', 'W2': 'medium', 'W3': 'high', 'W4': 'low',
  }
};

export interface DetectedComponent {
  id: string;
  type: 'connector' | 'wire' | 'splice';
  label: string;
  confidence: number;
  bbox: { x: number; y: number; w: number; h: number };
  pinCount?: number;
  signalType?: string;
  riskLevel?: 'low' | 'medium' | 'high';
}

export const mockDetectionResults: DetectedComponent[] = [
  { id: 'C1', type: 'connector', label: 'Main ECU', confidence: 0.96, bbox: { x: 100, y: 150, w: 80, h: 40 }, pinCount: 4, signalType: 'CAN_BUS', riskLevel: 'low' },
  { id: 'C2', type: 'connector', label: 'Sensor A', confidence: 0.94, bbox: { x: 400, y: 100, w: 60, h: 60 }, pinCount: 4, signalType: 'CAN_BUS', riskLevel: 'medium' },
  { id: 'C3', type: 'connector', label: 'Sensor B', confidence: 0.91, bbox: { x: 400, y: 250, w: 60, h: 60 }, pinCount: 4, signalType: 'CAN_BUS', riskLevel: 'low' },
  { id: 'C4', type: 'connector', label: 'Power Dist', confidence: 0.98, bbox: { x: 700, y: 180, w: 100, h: 50 }, pinCount: 4, signalType: 'POWER', riskLevel: 'high' },
  { id: 'SP1', type: 'splice', label: 'Splice-1', confidence: 0.87, bbox: { x: 280, y: 190, w: 30, h: 30 }, pinCount: 2, signalType: 'CAN_BUS', riskLevel: 'medium' },
  { id: 'W1', type: 'wire', label: 'CAN_H', confidence: 0.93, bbox: { x: 180, y: 165, w: 220, h: 10 }, pinCount: 0, signalType: 'CAN_BUS', riskLevel: 'low' },
  { id: 'W2', type: 'wire', label: 'CAN_L', confidence: 0.91, bbox: { x: 180, y: 255, w: 220, h: 10 }, pinCount: 0, signalType: 'CAN_BUS', riskLevel: 'low' },
  { id: 'W3', type: 'wire', label: 'PWR_12V', confidence: 0.95, bbox: { x: 460, y: 130, w: 240, h: 10 }, pinCount: 0, signalType: 'POWER', riskLevel: 'medium' },
  { id: 'W4', type: 'wire', label: 'GND', confidence: 0.99, bbox: { x: 460, y: 260, w: 240, h: 10 }, pinCount: 0, signalType: 'GROUND', riskLevel: 'low' },
];
