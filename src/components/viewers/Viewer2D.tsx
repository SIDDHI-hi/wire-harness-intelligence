import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Stage, Layer, Rect, Text, Line, Group, Circle } from 'react-konva';
import { useStore } from '../../store/useStore';

// --- PREMIUM ENTERPRISE DESIGN TOKEN SYSTEM ---
const THEME = {
  // Deep, rich blacks
  bg: '#000000',
  nodeFill: '#0A0A0A',
  nodeStroke: 'rgba(255, 255, 255, 0.08)',
  
  // Clean typography
  text: '#F4F4F5', // zinc-50
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  
  // Wires fade into the background until needed
  wireRecessive: '#1A1A1A', 
  
  // The primary brand glow
  accent: '#00E5FF',
};

const NODE_LAYOUT = {
  height: 44,       // Fixed sleek height
  paddingX: 24,     // Wide breathing room
  radius: 22,       // Perfect pill shape (half of height)
};

export const Viewer2D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  
  const { data, updateNodePosition, setSelectedItem, selectedItem, highlightedPath } = useStore();

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Smooth, native-feeling zoom
  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const scaleBy = 1.05; // Softer zoom increments for a premium feel
    const stage = e.target.getStage();
    const oldScale = stage.scaleX();
    const mousePointTo = {
      x: stage.getPointerPosition().x / oldScale - stage.x() / oldScale,
      y: stage.getPointerPosition().y / oldScale - stage.y() / oldScale,
    };
    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    stage.scale({ x: newScale, y: newScale });
    const newPos = {
      x: -(mousePointTo.x - stage.getPointerPosition().x / newScale) * newScale,
      y: -(mousePointTo.y - stage.getPointerPosition().y / newScale) * newScale,
    };
    stage.position(newPos);
  };

  if (!data) return <div className="w-full h-full flex items-center justify-center text-[#00E5FF] font-mono text-xs tracking-[0.2em]">INITIALIZING CANVAS...</div>;

  const rawNodes = data.connectors || data.nodes || [];
  const rawWires = data.wires || data.connections || [];

  // Dynamic layout calculation
  const safeNodes = useMemo(() => {
    const total = rawNodes.length;
    return rawNodes.map((n: any, i: number) => {
      const radius = 250;
      const angle = (i / total) * Math.PI * 2;
      const x = n.x !== undefined ? n.x : Math.cos(angle) * radius + 350;
      const y = n.y !== undefined ? n.y : Math.sin(angle) * radius + 280;

      // Measure text to create perfect pill shapes
      const label = n.label || n.id || "COMPONENT";
      const measurementText = new window.Konva.Text({
        text: label,
        fontSize: 12,
        fontFamily: THEME.fontFamily,
        fontStyle: '600',
      });

      return {
        ...n, x, y,
        id: n.id || `node_${i}`,
        label: label,
        rectWidth: measurementText.width() + (NODE_LAYOUT.paddingX * 2),
      };
    });
  }, [rawNodes]);

  // Premium, muted color palette for AI classifications
  const getPremiumColor = (colorString: string) => {
    if (!colorString) return THEME.accent;
    const c = colorString.toLowerCase();
    if (c.includes('red')) return '#FF453A';    // Apple Red
    if (c.includes('blue')) return '#0A84FF';   // Apple Blue
    if (c.includes('green')) return '#32D74B';  // Apple Green
    if (c.includes('yellow')) return '#FFD60A'; // Apple Yellow
    if (c.includes('orange')) return '#FF9F0A'; // Apple Orange
    return THEME.accent;
  };

  return (
    // The subtle "blueprint" dot matrix background
    <div ref={containerRef} className="w-full h-full relative bg-black overflow-hidden cursor-grab active:cursor-grabbing"
         style={{
           backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
           backgroundSize: '24px 24px',
           backgroundPosition: 'center center'
         }}>
      
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Stage width={dimensions.width} height={dimensions.height} draggable onWheel={handleWheel}>
          <Layer> 
            
            {/* --- WIRES (Recessive by default, vibrant on interaction) --- */}
            {rawWires.map((wire: any, index: number) => {
              const source = safeNodes.find((c: any) => c.id === wire.source);
              const target = safeNodes.find((c: any) => c.id === wire.target);
              if (!source || !target) return null;
              
              const startX = source.x + source.rectWidth / 2;
              const startY = source.y + NODE_LAYOUT.height / 2;
              const endX = target.x + target.rectWidth / 2;
              const endY = target.y + NODE_LAYOUT.height / 2;
              
              const isSelected = selectedItem?.id === wire.id;
              const isHovered = hoveredId === wire.id;
              const isHighlighted = highlightedPath?.includes(wire.id);
              const isActive = isSelected || isHovered || isHighlighted;
              
              const activeColor = getPremiumColor(wire.wire_color || wire.label);
              
              // Only show the bright color if it's interacted with. Otherwise, fade it out.
              const renderColor = isActive ? activeColor : THEME.wireRecessive;
              const zIndex = isActive ? 10 : 1; // Bring active wires to front

              return (
                <Group 
                  key={wire.id || `wire_${index}`} 
                  onClick={() => setSelectedItem({ type: 'wire', ...wire })}
                  onMouseEnter={(e) => { 
                    setHoveredId(wire.id);
                    e.target.getStage()!.container().style.cursor = 'pointer'; 
                  }}
                  onMouseLeave={(e) => { 
                    setHoveredId(null);
                    e.target.getStage()!.container().style.cursor = 'grab'; 
                  }}
                >
                  <Line
                    points={[startX, startY, endX, endY]}
                    stroke={renderColor}
                    strokeWidth={isActive ? 2 : 1.5}
                    hitStrokeWidth={20}
                    shadowColor={activeColor}
                    shadowBlur={isActive ? 12 : 0} // Soft glow only when active
                    shadowOpacity={0.5}
                  />
                  {/* Microscopic connection dots */}
                  <Circle x={startX} y={startY} radius={isActive ? 3 : 2} fill={renderColor} />
                  <Circle x={endX} y={endY} radius={isActive ? 3 : 2} fill={renderColor} />
                </Group>
              );
            })}

            {/* --- NODES (Sleek, pill-shaped chips) --- */}
            {safeNodes.map((c: any) => {
              const isSelected = selectedItem?.id === c.id;
              const isHovered = hoveredId === c.id;
              const isHighlighted = highlightedPath?.includes(c.id);
              const isActive = isSelected || isHovered || isHighlighted;

              return (
                <Group 
                  key={c.id} x={c.x} y={c.y} draggable
                  onDragMove={(e) => updateNodePosition(c.id, e.target.x(), e.target.y())}
                  onClick={(e) => {
                    e.cancelBubble = true;
                    setSelectedItem({ type: 'node', ...c });
                  }}
                  onMouseEnter={(e) => { 
                    setHoveredId(c.id);
                    e.target.getStage()!.container().style.cursor = 'pointer'; 
                  }}
                  onMouseLeave={(e) => { 
                    setHoveredId(null);
                    e.target.getStage()!.container().style.cursor = 'grab'; 
                  }}
                >
                  {/* Main Pill Body */}
                  <Rect
                    width={c.rectWidth}
                    height={NODE_LAYOUT.height}
                    fill={THEME.nodeFill}
                    stroke={isActive ? THEME.accent : THEME.nodeStroke}
                    strokeWidth={1}
                    cornerRadius={NODE_LAYOUT.radius}
                    // Inner shadow for depth
                    shadowColor="black"
                    shadowBlur={10}
                    shadowOpacity={0.5}
                    shadowOffset={{ x: 0, y: 4 }}
                  />
                  
                  {/* Perfect Typography */}
                  <Text
                    width={c.rectWidth}
                    height={NODE_LAYOUT.height}
                    text={c.label}
                    fill={isActive ? THEME.text : 'rgba(244, 244, 245, 0.7)'}
                    fontSize={11}
                    fontFamily={THEME.fontFamily}
                    fontStyle="600"
                    align="center"
                    verticalAlign="middle" // Automatically centers text vertically!
                    letterSpacing={0.5}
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