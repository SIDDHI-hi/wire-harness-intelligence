import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Stage, Layer, Rect, Text, Line, Group, Circle } from 'react-konva';
import Konva from 'konva'; 
import { useStore } from '../../store/useStore';

// --- CLEAN LIGHT ENTERPRISE THEME ---
const THEME = {
  bg: '#F8F9FA',
  nodeFill: '#FFFFFF',
  nodeStroke: '#CBD5E1', 
  text: '#334155', 
  fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  wireRecessive: 'rgba(148, 163, 184, 0.5)', 
  accent: '#0284C7',
};

const NODE_LAYOUT = {
  height: 40,       
  paddingX: 20,     
  radius: 6, // Slightly rounded corners instead of pills for a CAD look
};

export const Viewer2D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  
  const { data, updateNodePosition, setSelectedItem, selectedItem } = useStore();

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

  if (!data) return <div className="w-full h-full flex items-center justify-center text-[#0284C7] bg-[#F8F9FA]">INITIALIZING CANVAS...</div>;

  const rawNodes = data.connectors || data.nodes || [];
  const rawWires = data.wires || data.connections || [];

  const safeNodes = useMemo(() => {
    const total = rawNodes.length;
    const columns = Math.ceil(Math.sqrt(total)); 
    // MASSIVELY WIDENED THE 2D GRID TO PREVENT OVERLAP
    const spacingX = 400; 
    const spacingY = 150; 
    const startOffsetX = 100;
    const startOffsetY = 100;

    return rawNodes.map((n: any, i: number) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      
      const x = n.x !== undefined ? n.x : startOffsetX + (col * spacingX);
      const y = n.y !== undefined ? n.y : startOffsetY + (row * spacingY);

      const label = n.label || n.id || "COMPONENT";
      const measurementText = new Konva.Text({
        text: label, fontSize: 12, fontFamily: THEME.fontFamily, fontStyle: '600',
      });

      return {
        ...n, x, y, id: n.id || `node_${i}`, label: label,
        rectWidth: measurementText.width() + (NODE_LAYOUT.paddingX * 2),
      };
    });
  }, [rawNodes]);

  const getPremiumColor = (colorString: string) => {
    if (!colorString) return THEME.wireRecessive;
    const c = colorString.toLowerCase();
    if (c.includes('red')) return '#EF4444';    
    if (c.includes('blue')) return '#3B82F6';   
    if (c.includes('green')) return '#10B981';  
    if (c.includes('yellow')) return '#F59E0B'; 
    return THEME.wireRecessive;
  };

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden cursor-grab active:cursor-grabbing bg-[#F8F9FA]"
         style={{ backgroundImage: 'radial-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
      
      {dimensions.width > 0 && dimensions.height > 0 && (
        <Stage width={dimensions.width} height={dimensions.height} draggable onWheel={handleWheel}>
          <Layer> 
            
            {/* WIRES */}
            {rawWires.map((wire: any, index: number) => {
              const source = safeNodes.find((c: any) => c.id === wire.source);
              const target = safeNodes.find((c: any) => c.id === wire.target);
              if (!source || !target) return null;
              
              const startX = source.x + source.rectWidth / 2;
              const startY = source.y + NODE_LAYOUT.height / 2;
              const endX = target.x + target.rectWidth / 2;
              const endY = target.y + NODE_LAYOUT.height / 2;
              
              const controlPointX1 = startX + (endX - startX) / 2;
              const controlPointY1 = startY;
              const controlPointX2 = startX + (endX - startX) / 2;
              const controlPointY2 = endY;

              const isSelected = selectedItem?.id === wire.id;
              const isHovered = hoveredId === wire.id;
              const isActive = isSelected || isHovered;
              
              const activeColor = getPremiumColor(wire.wire_color || wire.label);
              const renderColor = isActive ? THEME.accent : activeColor;

              return (
                <Group 
                  key={wire.id || `wire_${index}`} 
                  onClick={() => setSelectedItem({ type: 'wire', ...wire })}
                  onMouseEnter={(e) => { setHoveredId(wire.id); e.target.getStage()!.container().style.cursor = 'pointer'; }}
                  onMouseLeave={(e) => { setHoveredId(null); e.target.getStage()!.container().style.cursor = 'grab'; }}
                >
                  <Line
                    points={[startX, startY, controlPointX1, controlPointY1, controlPointX2, controlPointY2, endX, endY]}
                    bezier={true}
                    stroke={renderColor}
                    strokeWidth={isActive ? 3 : 2}
                    hitStrokeWidth={20}
                  />
                  <Circle x={startX} y={startY} radius={3} fill={renderColor} />
                  <Circle x={endX} y={endY} radius={3} fill={renderColor} />
                </Group>
              );
            })}

            {/* NODES */}
            {safeNodes.map((c: any) => {
              const isSelected = selectedItem?.id === c.id;
              const isHovered = hoveredId === c.id;
              const isActive = isSelected || isHovered;

              return (
                <Group 
                  key={c.id} x={c.x} y={c.y} draggable
                  onDragMove={(e) => updateNodePosition(c.id, e.target.x(), e.target.y())}
                  onClick={(e) => { e.cancelBubble = true; setSelectedItem({ type: 'node', ...c }); }}
                  onMouseEnter={(e) => { setHoveredId(c.id); e.target.getStage()!.container().style.cursor = 'pointer'; }}
                  onMouseLeave={(e) => { setHoveredId(null); e.target.getStage()!.container().style.cursor = 'grab'; }}
                >
                  <Rect
                    width={c.rectWidth}
                    height={NODE_LAYOUT.height}
                    fill={THEME.nodeFill}
                    stroke={isActive ? THEME.accent : THEME.nodeStroke}
                    strokeWidth={isActive ? 2 : 1}
                    cornerRadius={NODE_LAYOUT.radius}
                    shadowColor="rgba(0,0,0,0.05)"
                    shadowBlur={5}
                    shadowOffset={{ x: 0, y: 2 }}
                  />
                  <Text
                    width={c.rectWidth}
                    height={NODE_LAYOUT.height}
                    text={c.label}
                    fill={isActive ? THEME.accent : THEME.text}
                    fontSize={12}
                    fontFamily={THEME.fontFamily}
                    fontStyle="600"
                    align="center"
                    verticalAlign="middle" 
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