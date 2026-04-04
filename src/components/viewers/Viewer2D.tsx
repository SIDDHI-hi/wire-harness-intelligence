import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Stage, Layer, Rect, Text, Line, Group } from 'react-konva';
import { useStore } from '../../store/useStore';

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
  pulse: '#00f0ff', // Match cyan pulse theme
};

export const Viewer2D: React.FC = () => {
  const { data, compareMode, faultMode, pulsingIds } = useStore();

  const getColor = (id: string, type: 'connector' | 'wire') => {
    if (pulsingIds.includes(id)) return COLORS.pulse;
    if (compareMode) {
      const state = data?.diff_state?.[id]; // Optional chaining added
      return COLORS[state as keyof typeof COLORS] || COLORS.default;
    }
    if (faultMode) {
      const state = data?.risk_score?.[id]; // Optional chaining added
      return COLORS[state as keyof typeof COLORS] || COLORS.default;
    }
    return type === 'wire' ? COLORS.wire : '#171717';
  };

  const getStroke = (id: string) => {
    if (pulsingIds.includes(id)) return COLORS.pulse;
    if (compareMode || faultMode) return getColor(id, 'connector');
    return '#3f3f46';
  };

  const getGlow = (id: string) => pulsingIds.includes(id) ? 15 : 0;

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

  // 1. Failsafe for no data
  if (!data) {
    return (
      <div className="w-full h-full bg-[#0a0a0a] flex items-center justify-center font-mono text-neon-amber">
        <p>Awaiting valid 2D Neural Netlist...</p>
      </div>
    );
  }

  // 2. Normalize Data Arrays
  const rawNodes = data.connectors || data.nodes || [];
  const rawWires = data.wires || data.connections || [];

  // 3. Fallback Coordinates (Arranges nodes in a circle if X/Y are missing)
  const safeNodes = useMemo(() => {
    const total = rawNodes.length;
    return rawNodes.map((n: any, i: number) => {
      const radius = 250; // Radius of the 2D circle
      const angle = (i / total) * Math.PI * 2;
      return {
        ...n,
        // Center the circle around (400, 300) inside the Konva Layer
        x: n.x !== undefined ? n.x : Math.cos(angle) * radius + 350,
        y: n.y !== undefined ? n.y : Math.sin(angle) * radius + 280,
        width: n.width || 120, // Default width for AI nodes
        height: n.height || 40,
        id: n.id || `node_${i}`
      };
    });
  }, [rawNodes]);


  return (
    <div ref={containerRef} className="w-full h-full relative bg-[#0a0a0a] overflow-hidden flex items-center justify-center">
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Stage width={dimensions.width} height={dimensions.height} className="absolute inset-0">
          <Layer x={dimensions.width / 2 - 400} y={dimensions.height / 2 - 300}>
            {renderGrid(dimensions.width, dimensions.height)}
          
          {/* Render Wires */}
          {rawWires.map((wire: any, index: number) => {
            const source = safeNodes.find((c: any) => c.id === wire.source);
            const target = safeNodes.find((c: any) => c.id === wire.target);
            
            if (!source || !target) return null; // Failsafe if connections are broken
            
            const startX = source.x + source.width / 2;
            const startY = source.y + source.height / 2;
            const endX = target.x + target.width / 2;
            const endY = target.y + target.height / 2;

            return (
              <Group key={wire.id || `wire_${index}`}>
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
                  text={wire.label || wire.wire_color || ''} // Fallback to wire_color if label missing
                  fill="#9ca3af"
                  fontSize={12}
                />
              </Group>
            );
          })}

          {/* Render Connectors */}
          {safeNodes.map((c: any) => {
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
                  text={c.label || c.id} // Fallback to ID if label missing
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
    </div>
  );
};