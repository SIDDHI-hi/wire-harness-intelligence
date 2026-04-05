import React from 'react';
import { useStore } from '../../store/useStore';
import { Info, Cpu, Activity } from 'lucide-react';

export const InspectorPanel: React.FC = () => {
  const { selectedItem } = useStore();

  if (!selectedItem) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 font-mono p-4 text-center">
        <Info size={48} className="mb-4 opacity-50" />
        <p>Select a node or wire in the 2D Schematic to inspect its properties.</p>
      </div>
    );
  }

  const isNode = selectedItem.type === 'node';

  return (
    <div className="w-full h-full bg-[#0a0a0a] p-6 font-mono overflow-auto">
      <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
        {isNode ? <Cpu className="text-[#00f0ff]" /> : <Activity className="text-neon-amber" />}
        <div>
          <h2 className="text-xl font-bold text-white tracking-widest">{selectedItem.label || selectedItem.id || 'Connection'}</h2>
          <span className="text-xs text-gray-400 uppercase tracking-widest">{isNode ? 'Component Node' : 'Wire Path'}</span>
        </div>
      </div>

      <div className="space-y-4">
        {Object.entries(selectedItem).map(([key, value]) => {
          // Hide internal rendering coordinates from the user
          if (['x', 'y', 'width', 'height', 'type'].includes(key)) return null;
          
          return (
            <div key={key} className="bg-dark-800 p-3 rounded border border-white/5">
              <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">{key}</div>
              <div className="text-sm text-gray-200 break-words">
                {typeof value === 'object' ? JSON.stringify(value) : String(value)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};