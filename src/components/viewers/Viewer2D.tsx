import React, { useRef, useState, useEffect } from 'react';
import { Stage, Layer, Rect, Text, Line, Group } from 'react-konva';
import { useStore } from '../../store/useStore';
import { mockDetectionResults } from '../../mockData';

const COLORS = {
  default: '#262626',
  wire: '#4b5563',
  added: '#10b981',
  removed: '#ef4444',
  modified: '#f59e0b',
  unchanged: '#374151',
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#10b981',
  pulse: '#f59e0b',
};

export const Viewer2D: React.FC = () => {
  const { data, compareMode, faultMode, pulsingIds, detectionResults, uploadedImageUrl } = useStore();
  const [showAI, setShowAI] = useState(false);

  const getColor = (id: string, type: 'connector' | 'wire') => {
    if (pulsingIds.includes(id)) return COLORS.pulse;
    if (compareMode) {
      const state = data.diff_state[id];
      return COLORS[state as keyof typeof COLORS] || COLORS.default;
    }
    if (faultMode) {
      const state = data.risk_score[id];
      return COLORS[state as keyof typeof COLORS] || COLORS.default;
    }
    return type === 'wire' ? COLORS.wire : '#171717'; // dark-800 for default connector
  };

  const getStroke = (id: string) => {
    if (pulsingIds.includes(id)) return COLORS.pulse;
    if (compareMode || faultMode) return getColor(id, 'connector');
    return '#3f3f46'; // zinc-700
  };

  const getGlow = (id: string) => pulsingIds.includes(id) ? 15 : 0;

  // Draw grid background
  const renderGrid = (width: number, height: number) => {
    const lines = [];
    for (let i = -width; i < width * 2; i += 50) {
      lines.push(<Line key={`v-${i}`} points={[i, -height, i, height * 2]} stroke="#1f2937" strokeWidth={1} />);
      lines.push(<Line key={`h-${i}`} points={[-width, i, width * 2, i]} stroke="#1f2937" strokeWidth={1} />);
    }
    return lines;
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-[#0a0a0a] overflow-hidden flex items-center justify-center">
      {uploadedImageUrl && (
        <img src={uploadedImageUrl} alt="Uploaded schematic" className="absolute inset-0 w-full h-full object-contain opacity-30" />
      )}
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Stage width={dimensions.width} height={dimensions.height} className="absolute inset-0">
          {/* Centering the 800x600 mocked schematic content */}
          <Layer x={dimensions.width / 2 - 400} y={dimensions.height / 2 - 300}>
            {renderGrid(dimensions.width, dimensions.height)}
          
          {/* Render Wires */}
          {data.wires.map((wire) => {
            const source = data.connectors.find(c => c.id === wire.source);
            const target = data.connectors.find(c => c.id === wire.target);
            if (!source || !target) return null;
            
            const startX = source.x + source.width / 2;
            const startY = source.y + source.height / 2;
            const endX = target.x + target.width / 2;
            const endY = target.y + target.height / 2;

            return (
              <Group key={wire.id}>
                <Line
                  points={[startX, startY, endX, endY]}
                  stroke={getColor(wire.id, 'wire')}
                  strokeWidth={4}
                  shadowColor={getStroke(wire.id)}
                  shadowBlur={getGlow(wire.id)}
                />
                <Text
                  x={(startX + endX) / 2}
                  y={(startY + endY) / 2 - 15}
                  text={wire.label}
                  fill="#9ca3af"
                  fontSize={12}
                />
              </Group>
            );
          })}

          {/* Render Connectors */}
          {data.connectors.map((c) => {
            const isPulsing = pulsingIds.includes(c.id);
            return (
              <Group key={c.id} x={c.x} y={c.y}>
                <Rect
                  width={c.width}
                  height={c.height}
                  fill={getColor(c.id, 'connector')}
                  stroke={getStroke(c.id)}
                  strokeWidth={2}
                  cornerRadius={4}
                  shadowColor={getStroke(c.id)}
                  shadowBlur={getGlow(c.id)}
                  shadowOpacity={isPulsing ? 0.8 : 0}
                />
                <Text
                  x={10}
                  y={12}
                  text={c.label}
                  fill="#e5e5e5"
                  fontSize={12}
                  fontFamily="Inter"
                  fontStyle="bold"
                />
              </Group>
            );
          })}
          </Layer>
        </Stage>
      )}

      <button 
        onClick={() => setShowAI(!showAI)}
        className="absolute top-4 right-4 z-20 glass-panel text-neon-amber font-mono text-xs px-3 py-1 rounded-lg"
      >
        {showAI ? "📐 Show Raw Schematic" : "🔍 Show AI Detection"}
      </button>

      {showAI && dimensions.width > 0 && dimensions.height > 0 && (
        <div 
          className="absolute pointer-events-none z-10" 
          style={{
            width: 800,
            height: 600,
            left: dimensions.width / 2 - 400,
            top: dimensions.height / 2 - 300,
          }}
        >
          {(detectionResults && detectionResults.length > 0 ? detectionResults : mockDetectionResults).map(comp => {
            const isConnector = comp.type === 'connector';
            const isSplice = comp.type === 'splice';
            const isWire = comp.type === 'wire';

            return (
              <div 
                key={comp.id}
                className={`absolute ${
                  isConnector ? 'border-2 border-neon-amber glow-amber rounded-sm' : ''
                } ${
                  isSplice ? 'border-2 border-orange-400 rounded-full' : ''
                } ${
                  isWire ? 'border border-neon-green glow-green rounded-sm opacity-70' : ''
                }`}
                style={{
                  left: comp.bbox.x,
                  top: comp.bbox.y,
                  width: comp.bbox.w,
                  height: comp.bbox.h
                }}
              >
                <div className={`absolute -top-4 left-0 font-mono text-[10px] whitespace-nowrap px-1 ${
                  isConnector ? 'bg-neon-amber/20 text-neon-amber' : ''
                } ${
                  isSplice ? 'bg-orange-400/20 text-orange-400' : ''
                } ${
                  isWire ? 'bg-neon-green/20 text-neon-green' : ''
                }`}>
                  {comp.id} {Math.round(comp.confidence * 100)}%
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAI && (
        <div className="absolute bottom-0 left-0 w-full bg-dark-900/80 text-gray-400 font-mono text-xs text-center py-1 z-20">
          4 Connectors · 4 Wires · 1 Splice · Avg Confidence: 93.8%
        </div>
      )}
    </div>
  );
};
