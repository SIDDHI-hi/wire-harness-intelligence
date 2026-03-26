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
