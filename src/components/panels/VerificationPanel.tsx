import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { CheckCircle, AlertTriangle } from 'lucide-react';

export const VerificationPanel: React.FC = () => {
  const { data } = useStore();
  // Keep track of which rows the engineer has manually verified
  const [verifiedRows, setVerifiedRows] = useState<Set<number>>(new Set());

  if (!data) return null;

  const connections = data.connections || data.wires || [];

  const toggleVerify = (index: number) => {
    const newVerified = new Set(verifiedRows);
    if (newVerified.has(index)) {
      newVerified.delete(index);
    } else {
      newVerified.add(index);
    }
    setVerifiedRows(newVerified);
  };

  return (
    <div className="w-full h-full bg-[#0a0a0a] flex flex-col p-4 font-mono overflow-hidden">
      <div className="flex justify-between items-end mb-4">
        <div>
          <h2 className="text-xl text-white font-bold tracking-[0.2em]">NETLIST VERIFICATION</h2>
          <p className="text-xs text-gray-400">HUMAN-IN-THE-LOOP VALIDATION MODULE</p>
        </div>
        <div className="text-xs text-[#00f0ff]">
          Verified: {verifiedRows.size} / {connections.length}
        </div>
      </div>

      {/* Table Container with scroll */}
      <div className="flex-1 overflow-auto border border-white/10 rounded">
        <table className="w-full text-left text-xs text-gray-300">
          <thead className="bg-dark-800 text-gray-500 sticky top-0">
            <tr>
              <th className="p-3 font-medium">STATUS</th>
              <th className="p-3 font-medium">SOURCE</th>
              <th className="p-3 font-medium">TARGET</th>
              <th className="p-3 font-medium">WIRE</th>
              <th className="p-3 font-medium">AI CONFIDENCE</th>
            </tr>
          </thead>
          <tbody>
            {connections.map((wire: any, index: number) => {
              const confidence = wire.confidence || 85; // Fallback if AI forgets
              const isVerified = verifiedRows.has(index);
              
              // Color code the confidence score
              let confColor = "text-green-400";
              if (confidence < 70) confColor = "text-amber-400";
              if (confidence < 40) confColor = "text-red-400";

              return (
                <tr 
                  key={index} 
                  className={`border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer ${isVerified ? 'bg-green-900/10' : ''}`}
                  onClick={() => toggleVerify(index)}
                >
                  <td className="p-3">
                    {isVerified ? (
                      <CheckCircle size={16} className="text-green-500" />
                    ) : (
                      <div className="w-4 h-4 border border-gray-600 rounded-sm"></div>
                    )}
                  </td>
                  <td className="p-3 truncate max-w-[100px]">{wire.source}</td>
                  <td className="p-3 truncate max-w-[100px]">{wire.target}</td>
                  <td className="p-3">{wire.wire_color || wire.label || 'N/A'}</td>
                  <td className={`p-3 font-bold flex items-center gap-2 ${confColor}`}>
                    {confidence < 70 && <AlertTriangle size={12} />}
                    {confidence}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};