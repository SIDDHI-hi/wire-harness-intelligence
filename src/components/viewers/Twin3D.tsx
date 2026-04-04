import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Box, Cylinder, Text, Edges } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../../store/useStore';

const COLORS: any = {
  default: '#6b7280', // Changed from very dark grey to medium grey
  wire: '#9ca3af',    // Brighter wire color
  added: '#10b981',
  removed: '#ef4444',
  modified: '#f59e0b',
  unchanged: '#4b5563', // Brighter unchanged color
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#10b981',
  pulse: '#00f0ff',   // Made the pulse Cyan so it matches your neon theme!
};

const SCALE = 0.05; // Scale down 2D coordinates to 3D space

import type { Connector } from '../../mockData';

const Connector3D = ({ item, color, isPulsing, isSelected, onClick }: { item: Connector, color: string, isPulsing: boolean, isSelected?: boolean, onClick?: () => void }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (isSelected && meshRef.current) {
      meshRef.current.scale.setScalar(1.2);
    } else if (isPulsing && meshRef.current) {
      meshRef.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 5) * 0.1);
    } else if (meshRef.current) {
      meshRef.current.scale.setScalar(1);
    }
  });

  return (
    <group position={[item.x * SCALE - 20, -(item.y * SCALE - 10), 0]} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>
      <Box ref={meshRef} args={[item.width * SCALE, item.height * SCALE, 2]}>
        <meshStandardMaterial color={color} emissive={isPulsing || isSelected ? color : '#000000'} emissiveIntensity={isSelected ? 1.5 : (isPulsing ? 1 : 0)} />
        {isSelected && <Edges scale={1.05} color="white" />}
      </Box>
      <Text position={[0, item.height * SCALE / 2 + 0.5, 0]} fontSize={0.8} color="white">
        {item.label}
      </Text>
    </group>
  );
};

const Wire3D = ({ source, target, color, isPulsing }: { source: Connector, target: Connector, color: string, isPulsing: boolean }) => {
  // Calculate distance, midpoint and rotation
  const start = new THREE.Vector3(source.x * SCALE - 20, -(source.y * SCALE - 10), 0);
  const end = new THREE.Vector3(target.x * SCALE - 20, -(target.y * SCALE - 10), 0);
  
  const distance = start.distanceTo(end);
  const midpoint = start.clone().lerp(end, 0.5);
  
  const direction = end.clone().sub(start).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  const euler = new THREE.Euler().setFromQuaternion(quaternion);

  return (
    <group position={midpoint} rotation={euler}>
      <Cylinder args={[0.2, 0.2, distance, 8]}>
        <meshStandardMaterial color={color} emissive={isPulsing ? color : '#000000'} emissiveIntensity={isPulsing ? 1 : 0} />
      </Cylinder>
    </group>
  );
};

export const Twin3D: React.FC = () => {
  const { data, compareMode, faultMode, pulsingIds, detectionResults, selectedComponentId, setSelectedComponentId } = useStore();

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
    return type === 'wire' ? COLORS.wire : '#171717';
  };

  let renderConnectors = [];
  let renderWires = [];

  if (detectionResults && detectionResults.length > 0) {
    const nodes = detectionResults.filter(d => d.type === 'connector' || d.type === 'splice');
    
    renderConnectors = nodes.map(d => ({
      item: { id: d.id, x: d.bbox.x, y: d.bbox.y, width: d.bbox.w, height: d.bbox.h, label: d.label },
      color: d.type === 'connector' ? '#f59e0b' : '#f97316',
      isPulsing: false,
    }));

    for (let i = 1; i < nodes.length; i++) {
      renderWires.push({
        id: `dyn_w_${i}`,
        source: { id: nodes[i-1].id, x: nodes[i-1].bbox.x, y: nodes[i-1].bbox.y, width: nodes[i-1].bbox.w, height: nodes[i-1].bbox.h, label: nodes[i-1].label },
        target: { id: nodes[i].id, x: nodes[i].bbox.x, y: nodes[i].bbox.y, width: nodes[i].bbox.w, height: nodes[i].bbox.h, label: nodes[i].label },
        color: '#10b981',
        isPulsing: false,
      });
    }
  } else {
    renderConnectors = data.connectors.map(c => ({
      item: c,
      color: getColor(c.id, 'connector'),
      isPulsing: pulsingIds.includes(c.id)
    }));

    renderWires = data.wires.map(w => {
      const source = data.connectors.find(c => c.id === w.source);
      const target = data.connectors.find(c => c.id === w.target);
      if (!source || !target) return null;
      return {
        id: w.id,
        source,
        target,
        color: getColor(w.id, 'wire'),
        isPulsing: pulsingIds.includes(w.id)
      };
    }).filter(Boolean) as any[];
  }

  return (
    <div className="w-full h-full bg-[#0a0a0a]">
      <Canvas camera={{ position: [0, 0, 30], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <OrbitControls enableDamping dampingFactor={0.05} />
        
        {/* Draw Wires First */}
        {renderWires.map((w: any) => (
          <Wire3D 
            key={w.id}
            source={w.source} 
            target={w.target} 
            color={w.color}
            isPulsing={w.isPulsing}
          />
        ))}

        {/* Draw Connectors */}
        {renderConnectors.map((c: any) => (
          <Connector3D 
            key={c.item.id} 
            item={c.item} 
            color={c.color}
            isPulsing={c.isPulsing}
            isSelected={selectedComponentId === c.item.id}
            onClick={() => setSelectedComponentId(c.item.id)}
          />
        ))}
        
        <gridHelper args={[100, 100, '#1f2937', '#111827']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -5]} />
      </Canvas>
    </div>
  );
};
