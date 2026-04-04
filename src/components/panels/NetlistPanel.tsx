import React, { useState, useMemo } from 'react';
import { mockHarnessData, mockDetectionResults } from '../../mockData';
import { downloadCSV, downloadJSON } from '../../utils/exportUtils';
import { useStore } from '../../store/useStore';

const NetlistPanel: React.FC = () => {
  const [search, setSearch] = useState('');
  const { detectionResults } = useStore();

  const mergedData = useMemo(() => {
    const activeResults = detectionResults.length > 0 ? detectionResults : mockDetectionResults;
    return mockHarnessData.wires.map((wire) => {
      const confData = activeResults.find((d) => d.id === wire.id);
      return {
        ...wire,
        confidence: confData ? confData.confidence : 0,
      };
    });
  }, []);

  const filteredData = useMemo(() => {
    if (!search.trim()) return mergedData;
    const lowerSearch = search.toLowerCase();
    return mergedData.filter((d) => 
      d.id.toLowerCase().includes(lowerSearch) ||
      d.source.toLowerCase().includes(lowerSearch) ||
      d.target.toLowerCase().includes(lowerSearch) ||
      d.label.toLowerCase().includes(lowerSearch)
    );
  }, [mergedData, search]);

  const handleExportCSV = () => {
    const headers = ['Wire ID', 'From', 'To', 'Signal', 'Voltage', 'Confidence'];
    const rows = mergedData.map(d => [
      d.id, d.source, d.target, d.label, d.voltage, (d.confidence * 100).toFixed(0) + '%'
    ]);
    downloadCSV(headers, rows, `netlist_${Date.now()}.csv`);
  };

  const handleExportJSON = () => {
    downloadJSON(mergedData, `netlist_${Date.now()}.json`);
  };

  return (
    <div className="glass-panel flex flex-col h-full bg-dark-800 rounded-2xl overflow-hidden ring-1 ring-white/5 shadow-2xl p-4 gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-mono text-xs tracking-widest text-neon-amber uppercase font-semibold">
          📋 EXTRACTED NETLIST
        </h3>
        <div className="flex gap-2">
          <button 
            onClick={handleExportCSV}
            className="glass-panel px-3 py-1 text-xs font-mono text-neon-green border border-neon-green/30 rounded-lg hover:shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all"
          >
            Export CSV
          </button>
          <button 
            onClick={handleExportJSON}
            className="glass-panel px-3 py-1 text-xs font-mono text-neon-amber border border-neon-amber/30 rounded-lg hover:shadow-[0_0_10px_rgba(245,158,11,0.5)] transition-all"
          >
            Export JSON
          </button>
        </div>
      </div>

      <div className="text-gray-500 font-mono text-xs">
        Total Connections: 4  ·  Avg Confidence: 94.5%  ·  Connectors: 4  ·  Processing: 6.1s
      </div>

      <div>
        <input 
          type="text"
          placeholder="Filter by wire ID or connector..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-dark-900 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-gray-300 focus:outline-none focus:border-neon-amber/50 transition-colors"
        />
      </div>

      <div className="flex-1 overflow-auto rounded-lg border border-white/10">
        <table className="w-full text-left border-collapse">
          <thead className="bg-dark-900 sticky top-0 z-10">
            <tr>
              <th className="p-3 text-gray-500 font-mono text-xs uppercase tracking-wider font-semibold">Wire ID</th>
              <th className="p-3 text-gray-500 font-mono text-xs uppercase tracking-wider font-semibold">From</th>
              <th className="p-3 text-gray-500 font-mono text-xs uppercase tracking-wider font-semibold">To</th>
              <th className="p-3 text-gray-500 font-mono text-xs uppercase tracking-wider font-semibold">Signal</th>
              <th className="p-3 text-gray-500 font-mono text-xs uppercase tracking-wider font-semibold">Voltage</th>
              <th className="p-3 text-gray-500 font-mono text-xs uppercase tracking-wider font-semibold">Confidence</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map(wire => {
              const confPct = Math.round(wire.confidence * 100);
              let confColorClass = "text-red-400";
              if (confPct > 90) confColorClass = "text-neon-green";
              else if (confPct >= 70) confColorClass = "text-neon-amber";

              return (
                <tr key={wire.id} className="border-b border-white/5 text-sm font-mono hover:bg-white/5 text-gray-200 transition-colors">
                  <td className="p-3">{wire.id}</td>
                  <td className="p-3">{wire.source}</td>
                  <td className="p-3">{wire.target}</td>
                  <td className="p-3">{wire.label}</td>
                  <td className="p-3">{wire.voltage}</td>
                  <td className={`p-3 ${confColorClass} font-semibold`}>{confPct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default NetlistPanel;
