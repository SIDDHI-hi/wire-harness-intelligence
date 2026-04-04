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
  const { data, compareMode, faultMode, pulsingIds, detectionResults, selectedComponentId, setSelectedComponentId, uploadedImageUrl } = useStore();
  const [showAI, setShowAI] = useState(false);
  const [scale, setScale] = useState(1);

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
    <div 
      ref={containerRef} 
      className="w-full h-full relative bg-[#0a0a0a] overflow-hidden flex flex-col"
      onWheel={(e) => {
        e.preventDefault();
        setScale(prev => Math.min(3, Math.max(0.3, prev + (e.deltaY < 0 ? 0.1 : -0.1))));
      }}
    >
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'center center', transition: 'transform 0.15s ease' }} className="relative w-full h-full flex items-center justify-center">
      {(!showAI) && dimensions.width > 0 && dimensions.height > 0 && (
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

      {showAI && dimensions.width > 0 && dimensions.height > 0 && (() => {
        const activeResults = detectionResults && detectionResults.length > 0 ? detectionResults : mockDetectionResults;
        
        return (
          <div 
            className="absolute z-10" 
            style={{
              width: 800,
              height: 600,
              left: dimensions.width / 2 - 400,
              top: dimensions.height / 2 - 300,
            }}
          >
            <svg className="absolute inset-0 pointer-events-none" width="800" height="600">
              {activeResults.map((comp, idx) => {
                if (comp.type === 'wire') {
                  const nextNode = activeResults.slice(idx + 1).find(c => c.type === 'connector' || c.type === 'splice') || activeResults.find(c => c.type === 'connector' || c.type === 'splice');
                  if (!nextNode) return null;
                  
                  return (
                    <line 
                      key={`line-${comp.id}`}
                      x1={comp.bbox.x / 1.5} 
                      y1={comp.bbox.y / 1.2} 
                      x2={nextNode.bbox.x / 1.5} 
                      y2={nextNode.bbox.y / 1.2} 
                      stroke="#10b981" 
                      strokeWidth={2} 
                      opacity={0.8}
                    />
                  );
                }
                return null;
              })}
            </svg>

            {activeResults.map(comp => {
              const isConnector = comp.type === 'connector';
              const isSplice = comp.type === 'splice';
              const isWire = comp.type === 'wire';

              const left = comp.bbox.x / 1.5;
              const top = comp.bbox.y / 1.2;

              const isSelected = selectedComponentId === comp.id;

              if (isWire) {
                return (
                  <div key={comp.id} className="absolute text-[10px] font-mono text-neon-green bg-dark-900/80 px-1 rounded pointer-events-none" style={{ left, top, transform: 'translate(-50%, -150%)' }}>
                    {comp.id} — {comp.label}
                  </div>
                );
              }

              return (
                <div 
                  key={comp.id}
                  onClick={() => setSelectedComponentId(comp.id)}
                  className={`absolute cursor-pointer bg-dark-900 flex items-center justify-center font-mono text-xs whitespace-nowrap shadow-lg transition-all ${
                    isConnector ? 'border border-neon-amber text-neon-amber rounded px-3 py-1.5' : ''
                  } ${
                    isSplice ? 'border border-orange-400 text-orange-400 rounded-full w-10 h-10 text-center text-[10px] p-0' : ''
                  } ${
                    isSelected ? 'ring-2 ring-white shadow-[0_0_15px_rgba(255,255,255,0.5)] z-20 scale-110' : 'hover:scale-105'
                  }`}
                  style={{
                    left,
                    top,
                    transform: 'translate(-50%, -50%)'
                  }}
                >
                  {isSplice ? comp.id : `${comp.id} — ${comp.label}`}
                </div>
              );
            })}
          </div>
        );
      })()}

      {showAI && (
        <div className="absolute bottom-0 left-0 w-full bg-dark-900/80 text-gray-400 font-mono text-xs text-center py-1 z-20">
          4 Connectors · 4 Wires · 1 Splice · Avg Confidence: 93.8%
        </div>
      )}
      </div>{/* end scale wrapper */}

      {/* Zoom controls */}
      <div className="absolute bottom-12 right-4 z-20 flex flex-col gap-1">
        <button onClick={() => setScale(prev => Math.min(3, prev + 0.2))} className="glass-panel font-mono text-neon-amber px-2 py-1 rounded text-sm hover:bg-white/10 transition-colors">+</button>
        <button onClick={() => setScale(prev => Math.max(0.3, prev - 0.2))} className="glass-panel font-mono text-neon-amber px-2 py-1 rounded text-sm hover:bg-white/10 transition-colors">−</button>
      </div>

      </div>{/* end flex-1 viewer area */}

      {/* Uploaded diagram preview */}
      {uploadedImageUrl && (
        <div className="border-t border-white/10 p-2 bg-dark-900/60">
          <span className="font-mono text-[10px] text-gray-500 tracking-widest uppercase block mb-1">UPLOADED DIAGRAM</span>
          <img src={uploadedImageUrl} alt="Uploaded scan" className="w-full object-contain max-h-40 rounded-lg border border-white/10 opacity-80" />
        </div>
      )}
    </div>
  );
};
