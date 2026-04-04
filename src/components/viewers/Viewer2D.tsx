import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Stage, Layer, Rect, Text, Line, Group, Circle } from 'react-konva';
import { useStore } from '../../store/useStore';

// --- PREMIUM ENTERPRISE DESIGN TOKEN SYSTEM ---
const THEME = {
  bg: '#000000',
  nodeFill: '#0A0A0A',
  nodeStroke: 'rgba(255, 255, 255, 0.08)',
  text: '#F4F4F5', 
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  wireRecessive: '#1A1A1A', 
  accent: '#00E5FF',
};

const NODE_LAYOUT = {
  height: 44,       
  paddingX: 24,     
  radius: 22,       
};

export const Viewer2D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  
  // 1. ADDED highlightedNodes HERE
  const { data, updateNodePosition, setSelectedItem, selectedItem, highlightedPath, highlightedNodes } = useStore();

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const handleWheel = (e: any) => {
    e.evt.preventDefault();
    const scaleBy = 1.05; 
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

  const safeNodes = useMemo(() => {
    const total = rawNodes.length;
    return rawNodes.map((n: any, i: number) => {
      const radius = 250;
      const angle = (i / total) * Math.PI * 2;
      const x = n.x !== undefined ? n.x : Math.cos(angle) * radius + 350;
      const y = n.y !== undefined ? n.y : Math.sin(angle) * radius + 280;

      const label = n.label || n.id || "COMPONENT";
      const measurementText = new (window as any).Konva.Text({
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

  const getPremiumColor = (colorString: string) => {
    if (!colorString) return THEME.accent;
    const c = colorString.toLowerCase();
    if (c.includes('red')) return '#FF453A';    
    if (c.includes('blue')) return '#0A84FF';   
    if (c.includes('green')) return '#32D74B';  
    if (c.includes('yellow')) return '#FFD60A'; 
    if (c.includes('orange')) return '#FF9F0A'; 
    return THEME.accent;
  };

  return (
    <div ref={containerRef} className="w-full h-full relative bg-black overflow-hidden cursor-grab active:cursor-grabbing"
         style={{
           backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
           backgroundSize: '24px 24px',
           backgroundPosition: 'center center'
         }}>
      
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Stage width={dimensions.width} height={dimensions.height} draggable onWheel={handleWheel}>
          <Layer> 
            
            {/* --- WIRES --- */}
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
              
              // 2. ALSO HIGHLIGHT WIRES IF SEARCH CONNECTS THEM
              const isSearchTarget = highlightedNodes && (highlightedNodes.includes(wire.source) && highlightedNodes.includes(wire.target));
              const isActive = isSelected || isHovered || isHighlighted || isSearchTarget;
              
              const activeColor = getPremiumColor(wire.wire_color || wire.label);
              const renderColor = isActive ? activeColor : THEME.wireRecessive;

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
                    shadowBlur={isActive ? 12 : 0} 
                    shadowOpacity={0.5}
                  />
                  <Circle x={startX} y={startY} radius={isActive ? 3 : 2} fill={renderColor} />
                  <Circle x={endX} y={endY} radius={isActive ? 3 : 2} fill={renderColor} />
                </Group>
              );
            })}

            {/* --- NODES --- */}
            {safeNodes.map((c: any) => {
              const isSelected = selectedItem?.id === c.id;
              const isHovered = hoveredId === c.id;
              const isHighlighted = highlightedPath?.includes(c.id);
              
              // 3. CHECK IF AI SEARCH FOUND THIS NODE
              const isSearchTarget = highlightedNodes?.includes(c.id);
              const isActive = isSelected || isHovered || isHighlighted || isSearchTarget;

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
                  <Rect
                    width={c.rectWidth}
                    height={NODE_LAYOUT.height}
                    fill={THEME.nodeFill}
                    // 4. APPLY MASSIVE NEON GLOW IF SEARCHED
                    stroke={isSearchTarget ? THEME.accent : (isActive ? THEME.accent : THEME.nodeStroke)}
                    strokeWidth={isSearchTarget ? 2 : 1}
                    cornerRadius={NODE_LAYOUT.radius}
                    shadowColor={isSearchTarget ? THEME.accent : "black"}
                    shadowBlur={isSearchTarget ? 25 : 10}
                    shadowOpacity={isSearchTarget ? 0.8 : 0.5}
                    shadowOffset={{ x: 0, y: isSearchTarget ? 0 : 4 }}
                  />
                  
                  <Text
                    width={c.rectWidth}
                    height={NODE_LAYOUT.height}
                    text={c.label}
                    fill={isSearchTarget ? THEME.bg : (isActive ? THEME.text : 'rgba(244, 244, 245, 0.7)')}
                    fontSize={11}
                    fontFamily={THEME.fontFamily}
                    fontStyle="600"
                    align="center"
                    verticalAlign="middle" 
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