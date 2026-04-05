import React, { useMemo, useState, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Text, Line, Grid, Box, TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../../store/useStore';

// --- CLEAN LIGHT ENTERPRISE THEME ---
const THEME = {
  bg: '#F8F9FA',      // Off-white canvas
  nodeFill: '#FFFFFF', // Crisp white boxes
  nodeHover: '#F1F5F9',// Light gray hover
  edge: '#CBD5E1',    // Subtle gray borders
  text: '#334155',    // Dark slate text for readability
  accent: '#0284C7',  // Professional Blue accent
};

const SCALE = 0.05;

const DraggableNode = ({ node, isSelected, setSelectedItem, updatePosition }: any) => {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const BoxVisuals = (
    <group
      onClick={(e) => { e.stopPropagation(); setSelectedItem({ type: 'node', ...node }); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={(e) => { e.stopPropagation(); setHovered(false); document.body.style.cursor = 'auto'; }}
    >
      {/* SHRUNK THE BOXES BY 60% SO THEY DON'T OVERLAP */}
      <Box args={[1.8, 0.8, 1.2]}>
        <meshStandardMaterial 
          color={hovered ? THEME.nodeHover : THEME.nodeFill} 
          emissive={isSelected ? THEME.accent : '#000000'}
          emissiveIntensity={isSelected ? 0.2 : 0}
          roughness={0.1} metalness={0.1}
        />
      </Box>
      <Box args={[1.82, 0.82, 1.22]}>
        <meshBasicMaterial color={isSelected ? THEME.accent : THEME.edge} wireframe transparent opacity={0.4} />
      </Box>
      <Text
        position={[0, 0.9, 0]} fontSize={0.3}
        color={isSelected ? THEME.accent : THEME.text}
        anchorX="center" anchorY="middle"
        fontWeight="bold"
      >
        {node.label}
      </Text>
    </group>
  );

  if (isSelected) {
    return (
      <TransformControls
        mode="translate"
        position={[node.x, node.y, node.z]}
        onMouseUp={() => {
          if (meshRef.current) {
            updatePosition(node.id, meshRef.current.position.x, meshRef.current.position.y, meshRef.current.position.z);
          }
        }}
      >
        <group ref={meshRef}>{BoxVisuals}</group>
      </TransformControls>
    );
  }

  return <group position={[node.x, node.y, node.z]}>{BoxVisuals}</group>;
};

export const Viewer3D: React.FC = () => {
  const { data, selectedItem, setSelectedItem, updateNodePosition3D } = useStore();
  const [orbitEnabled, setOrbitEnabled] = useState(true);

  if (!data) return <div className="w-full h-full flex items-center justify-center text-[#0284C7] bg-[#F8F9FA]">INITIALIZING 3D ENGINE...</div>;

  const rawNodes = data.connectors || data.nodes || [];
  const rawWires = data.wires || data.connections || [];

  const safeNodes = useMemo(() => {
    return rawNodes.map((n: any, i: number) => {
      let x = n.x !== undefined ? n.x : (n.coordinates_3d?.x !== undefined ? n.coordinates_3d.x * SCALE : null);
      let y = n.y !== undefined ? n.y : (n.coordinates_3d?.y !== undefined ? n.coordinates_3d.y * SCALE : null);
      let z = n.z !== undefined ? n.z : (n.coordinates_3d?.z !== undefined ? n.coordinates_3d.z * SCALE : null);

      // DOUBLED THE FALLBACK SPREAD DISTANCE
      if (x === null || y === null || z === null) {
        const columns = Math.ceil(Math.sqrt(rawNodes.length));
        x = ((i % columns) * 20) - 20; 
        y = 0;               
        z = (Math.floor(i / columns) * 20) - 20; 
      }

      return { ...n, x, y, z, id: n.id || `node_${i}`, label: n.label || n.id || "COMPONENT" };
    });
  }, [rawNodes]);

  const getPremiumColor = (colorString: string) => {
    if (!colorString) return THEME.edge;
    const c = colorString.toLowerCase();
    if (c.includes('red')) return '#EF4444';    
    if (c.includes('blue')) return '#3B82F6';   
    if (c.includes('green')) return '#10B981';  
    if (c.includes('yellow')) return '#F59E0B'; 
    return THEME.edge; // Default wire color in light mode
  };

  return (
    <div className="w-full h-full bg-[#F8F9FA] relative">
      <Canvas camera={{ position: [20, 15, 25], fov: 45 }}>
        <ambientLight intensity={1.5} />
        <directionalLight position={[10, 20, 10]} intensity={2} color="#ffffff" />

        {/* Crisp Light Grid */}
        <Grid infiniteGrid fadeDistance={100} sectionColor="#CBD5E1" sectionThickness={1} cellColor="#E2E8F0" cellThickness={0.5} position={[0, -0.5, 0]} />

        {/* WIRES */}
        {rawWires.map((wire: any, index: number) => {
          const source = safeNodes.find((c: any) => c.id === wire.source);
          const target = safeNodes.find((c: any) => c.id === wire.target);
          if (!source || !target) return null;

          const isSelected = selectedItem?.id === wire.id;
          return (
            <Line
              key={wire.id || `wire_${index}`}
              points={[new THREE.Vector3(source.x, source.y, source.z), new THREE.Vector3(target.x, target.y, target.z)]}
              color={isSelected ? THEME.accent : getPremiumColor(wire.wire_color || wire.label)}
              lineWidth={isSelected ? 4 : 2}
              transparent opacity={isSelected ? 1 : 0.8}
              onClick={(e) => { e.stopPropagation(); setSelectedItem({ type: 'wire', ...wire }); }}
            />
          );
        })}

        {/* NODES */}
        {safeNodes.map((node: any) => (
          <DraggableNode
            key={node.id}
            node={node}
            isSelected={selectedItem?.id === node.id}
            setSelectedItem={setSelectedItem}
            updatePosition={(id: string, x: number, y: number, z: number) => {
               updateNodePosition3D(id, x, y, z);
               setOrbitEnabled(true); 
            }}
          />
        ))}

        <OrbitControls makeDefault minDistance={5} maxDistance={150} enabled={!selectedItem || orbitEnabled} />
      </Canvas>
    </div>
  );
};