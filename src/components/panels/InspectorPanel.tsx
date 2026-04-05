import React, { useRef, useState } from 'react';
import { useStore } from '../../store/useStore';
import { Info, Cpu, Activity, Box, Upload, Loader2 } from 'lucide-react';

// --- Tell TypeScript about Google's custom <model-viewer> HTML tag ---
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
        src?: string;
        'auto-rotate'?: boolean;
        'camera-controls'?: boolean;
        'ar'?: boolean;
        alt?: string;
      };
    }
  }
}

export const InspectorPanel: React.FC = () => {
  const { selectedItem, upload3DModel } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  if (!selectedItem) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 font-mono p-4 text-center">
        <Info size={48} className="mb-4 opacity-50" />
        <p>Select a node or wire in the schematic to inspect its properties.</p>
      </div>
    );
  }

  const isNode = selectedItem.type === 'node';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedItem) return;

    setIsUploading(true);
    try {
      await upload3DModel(file, selectedItem.id);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input
    }
  };

  return (
    <div className="w-full h-full bg-[#0a0a0a] p-6 font-mono overflow-auto">
      {/* HEADER */}
      <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
        {isNode ? <Cpu className="text-[#00f0ff]" /> : <Activity className="text-orange-500" />}
        <div>
          <h2 className="text-xl font-bold text-white tracking-widest">{selectedItem.label || selectedItem.id || 'Connection'}</h2>
          <span className="text-xs text-gray-400 uppercase tracking-widest">{isNode ? 'Component Node' : 'Wire Path'}</span>
        </div>
      </div>

      {/* --- NEW: 3D DIGITAL TWIN VIEWER & UPLOADER --- */}
      {isNode && (
        <div className="mb-6 bg-white/5 border border-white/10 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs text-[#00f0ff] uppercase tracking-widest flex items-center gap-2 font-bold">
              <Box size={14} /> 3D Digital Twin
            </h3>
          </div>

          {/* Google Model Viewer */}
          {selectedItem.modelUrl ? (
            <div className="w-full h-48 bg-black/50 rounded border border-white/10 overflow-hidden mb-3 relative cursor-grab active:cursor-grabbing">
              <model-viewer
                src={selectedItem.modelUrl}
                auto-rotate
                camera-controls
                style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
              ></model-viewer>
            </div>
          ) : (
            <div className="w-full h-24 border border-dashed border-white/20 flex flex-col items-center justify-center text-gray-500 text-[10px] mb-3 bg-black/20 rounded tracking-widest">
              <Box size={24} className="mb-2 opacity-50" />
              NO 3D MODEL ASSIGNED
            </div>
          )}

          {/* Hidden File Input */}
          <input
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            ref={fileInputRef}
            onChange={handleFileUpload}
          />
          
          {/* Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-full py-2.5 bg-[#00f0ff]/10 hover:bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/30 rounded text-[10px] uppercase tracking-widest transition-colors flex items-center justify-center gap-2 font-bold disabled:opacity-50"
          >
            {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {isUploading ? 'UPLOADING TO CDN...' : (selectedItem.modelUrl ? 'REPLACE 3D MODEL' : 'UPLOAD .GLB / .GLTF')}
          </button>
        </div>
      )}

      {/* METADATA PROPERTIES LIST */}
      <div className="space-y-4 mt-2">
        <h3 className="text-xs text-gray-400 uppercase tracking-widest mb-2 font-bold">Raw Metadata</h3>
        {Object.entries(selectedItem).map(([key, value]) => {
          // Hide internal rendering coordinates and the model URL string from the raw properties list
          if (['x', 'y', 'width', 'height', 'type', 'modelUrl'].includes(key)) return null;
          
          return (
            <div key={key} className="bg-white/5 p-3 rounded border border-white/5">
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