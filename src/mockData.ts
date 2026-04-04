import { DiagramAnalysis, PipelineStage } from './types';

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
    'C1': 'unchanged',
    'C2': 'added',
    'C3': 'modified',
    'C4': 'unchanged',
    'W1': 'added',
    'W2': 'modified',
    'W3': 'removed',
    'W4': 'unchanged',
  },
  risk_score: {
    'C1': 'low',
    'C2': 'medium',
    'C3': 'low',
    'C4': 'high',
    'W1': 'low',
    'W2': 'medium',
    'W3': 'high',
    'W4': 'low',
  }
};

// --- Wire Harness Intelligence Mock Data ---

export const mockPipelineStages: PipelineStage[] = [
  { name: 'OpenCV Preprocessing', status: 'done', duration: 1.2 },
  { name: 'Florence-2 Detection', status: 'done', duration: 3.8 },
  { name: 'OpenCV Post-processing', status: 'done', duration: 0.9 },
  { name: 'Netlist Export', status: 'done', duration: 0.2 }
];

export const mockAnalyses: DiagramAnalysis[] = [
  {
    imageUrl: '/mock-blueprint-1.png',
    processedAt: '2026-04-04T12:00:00Z',
    components: [
      { id: 'C1', type: 'connector', label: 'ECU_MAIN', confidence: 0.99, bbox: { x: 50, y: 200, w: 120, h: 60 } },
      { id: 'C2', type: 'connector', label: 'SENSOR_FR', confidence: 0.95, bbox: { x: 300, y: 100, w: 50, h: 50 } },
      { id: 'C3', type: 'connector', label: 'SENSOR_FL', confidence: 0.96, bbox: { x: 300, y: 300, w: 50, h: 50 } },
      { id: 'SP1', type: 'splice', label: 'SPLICE_A', confidence: 0.88, bbox: { x: 200, y: 200, w: 20, h: 20 } },
      { id: 'W1', type: 'wire', label: 'W_PWR_MAIN', confidence: 0.92, bbox: { x: 170, y: 200, w: 30, h: 10 } },
      { id: 'W2', type: 'wire', label: 'W_SNS_1', confidence: 0.91, bbox: { x: 220, y: 150, w: 80, h: 50 } },
      { id: 'W3', type: 'wire', label: 'W_SNS_2', confidence: 0.89, bbox: { x: 220, y: 210, w: 80, h: 90 } },
      { id: 'W4', type: 'wire', label: 'W_GND', confidence: 0.94, bbox: { x: 170, y: 220, w: 130, h: 80 } },
    ],
    netlist: [
      { from: 'C1', to: 'SP1', wireId: 'W1', color: 'red' },
      { from: 'SP1', to: 'C2', wireId: 'W2', color: 'blue' },
      { from: 'SP1', to: 'C3', wireId: 'W3', color: 'blue' },
      { from: 'C1', to: 'C3', wireId: 'W4', color: 'black' },
    ]
  },
  {
    imageUrl: '/mock-blueprint-2.png',
    processedAt: '2026-04-04T12:05:00Z',
    components: [
      { id: 'C1', type: 'connector', label: 'BATTERY', confidence: 0.99, bbox: { x: 80, y: 50, w: 100, h: 100 } },
      { id: 'C2', type: 'connector', label: 'FUSEBOX_A', confidence: 0.94, bbox: { x: 400, y: 50, w: 150, h: 200 } },
      { id: 'C3', type: 'connector', label: 'ALTERNATOR', confidence: 0.91, bbox: { x: 100, y: 350, w: 120, h: 120 } },
      { id: 'C4', type: 'connector', label: 'STARTER', confidence: 0.87, bbox: { x: 400, y: 350, w: 130, h: 90 } },
      { id: 'SP1', type: 'splice', label: 'SPLICE_PWR', confidence: 0.85, bbox: { x: 280, y: 100, w: 25, h: 25 } },
      { id: 'SP2', type: 'splice', label: 'SPLICE_GND', confidence: 0.88, bbox: { x: 280, y: 400, w: 25, h: 25 } },
      { id: 'W1', type: 'wire', label: 'BATT_POS', confidence: 0.96, bbox: { x: 180, y: 90, w: 100, h: 20 } },
      { id: 'W2', type: 'wire', label: 'FUSE_IN', confidence: 0.93, bbox: { x: 305, y: 90, w: 95, h: 20 } },
      { id: 'W3', type: 'wire', label: 'ALT_OUT', confidence: 0.90, bbox: { x: 220, y: 150, w: 60, h: 200 } },
      { id: 'W4', type: 'wire', label: 'STRT_PWR', confidence: 0.89, bbox: { x: 305, y: 150, w: 95, h: 200 } },
      { id: 'W5', type: 'wire', label: 'STRT_GND', confidence: 0.94, bbox: { x: 305, y: 380, w: 95, h: 30 } },
      { id: 'W6', type: 'wire', label: 'BATT_GND', confidence: 0.97, bbox: { x: 140, y: 150, w: 140, h: 250 } },
    ],
    netlist: [
      { from: 'C1', to: 'SP1', wireId: 'W1', color: 'red' },
      { from: 'SP1', to: 'C2', wireId: 'W2', color: 'red' },
      { from: 'C3', to: 'SP1', wireId: 'W3', color: 'yellow' },
      { from: 'SP1', to: 'C4', wireId: 'W4', color: 'orange' },
      { from: 'C4', to: 'SP2', wireId: 'W5', color: 'black' },
      { from: 'C1', to: 'SP2', wireId: 'W6', color: 'black' },
    ]
  },
  {
    imageUrl: '/mock-blueprint-3.png',
    processedAt: '2026-04-04T12:15:00Z',
    components: [
      { id: 'C1', type: 'connector', label: 'DOOR_CTRL_L', confidence: 0.98, bbox: { x: 50, y: 150, w: 80, h: 100 } },
      { id: 'C2', type: 'connector', label: 'DOOR_CTRL_R', confidence: 0.97, bbox: { x: 650, y: 150, w: 80, h: 100 } },
      { id: 'C3', type: 'connector', label: 'BCM', confidence: 0.95, bbox: { x: 350, y: 250, w: 120, h: 150 } },
      { id: 'W1', type: 'wire', label: 'CAN_H_L', confidence: 0.94, bbox: { x: 130, y: 190, w: 220, h: 80 } },
      { id: 'W2', type: 'wire', label: 'CAN_L_L', confidence: 0.93, bbox: { x: 130, y: 210, w: 220, h: 80 } },
      { id: 'W3', type: 'wire', label: 'CAN_H_R', confidence: 0.92, bbox: { x: 470, y: 190, w: 180, h: 80 } },
      { id: 'W4', type: 'wire', label: 'CAN_L_R', confidence: 0.91, bbox: { x: 470, y: 210, w: 180, h: 80 } },
      { id: 'W5', type: 'wire', label: 'PWR_L', confidence: 0.95, bbox: { x: 130, y: 160, w: 220, h: 90 } },
      { id: 'W6', type: 'wire', label: 'PWR_R', confidence: 0.96, bbox: { x: 470, y: 160, w: 180, h: 90 } },
      { id: 'W7', type: 'wire', label: 'GND_L', confidence: 0.98, bbox: { x: 130, y: 230, w: 220, h: 100 } },
      { id: 'W8', type: 'wire', label: 'GND_R', confidence: 0.99, bbox: { x: 470, y: 230, w: 180, h: 100 } },
    ],
    netlist: [
      { from: 'C1', to: 'C3', wireId: 'W1', color: 'yellow' },
      { from: 'C1', to: 'C3', wireId: 'W2', color: 'green' },
      { from: 'C2', to: 'C3', wireId: 'W3', color: 'yellow' },
      { from: 'C2', to: 'C3', wireId: 'W4', color: 'green' },
      { from: 'C3', to: 'C1', wireId: 'W5', color: 'red' },
      { from: 'C3', to: 'C2', wireId: 'W6', color: 'red' },
      { from: 'C1', to: 'C3', wireId: 'W7', color: 'black' },
      { from: 'C2', to: 'C3', wireId: 'W8', color: 'black' },
    ]
  }
];
