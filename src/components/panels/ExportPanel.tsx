import React from 'react';
import { Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { useStore } from '../../store/useStore';

export const ExportPanel: React.FC = () => {
  const { data } = useStore();

  // Failsafe: Don't show export if there's no data
  if (!data) {
    return (
      <div className="w-full h-full flex items-center justify-center text-neon-amber font-mono">
        Awaiting Data...
      </div>
    );
  }

  // Download as JSON
  const handleDownloadJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aether_draft_netlist.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Download as CSV (Engineers love CSVs for Excel!)
  const handleDownloadCSV = () => {
    // Normalize data (handle Gemini vs Mock keys)
    const wires = data.connections || data.wires || [];
    
    if (wires.length === 0) {
      alert("No connections found to export.");
      return;
    }

    // Create CSV Headers
    let csvContent = "Source Node,Target Node,Wire Color/Label\n";

    // Add Rows
    wires.forEach((wire: any) => {
      const source = wire.source || "UNKNOWN";
      const target = wire.target || "UNKNOWN";
      const label = wire.wire_color || wire.label || "N/A";
      csvContent += `"${source}","${target}","${label}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aether_draft_netlist.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full h-full bg-[#0a0a0a] flex flex-col items-center justify-center p-8 text-center font-mono">
      <Download size={64} className="text-[#00f0ff] mb-6 opacity-80" />
      <h2 className="text-2xl text-white font-bold tracking-[0.2em] mb-2">EXTRACTION COMPLETE</h2>
      <p className="text-gray-400 mb-12 max-w-md">
        The legacy diagram has been successfully digitized. Download your draft netlist below to import into your Digital Twin environment.
      </p>

      <div className="flex gap-6">
        <button 
          onClick={handleDownloadJSON}
          className="flex items-center gap-3 px-6 py-4 bg-dark-800 border border-white/10 hover:border-[#00f0ff]/50 hover:bg-[#00f0ff]/10 text-white rounded transition-all group"
        >
          <FileJson className="text-gray-400 group-hover:text-[#00f0ff]" />
          <div className="text-left">
            <div className="font-bold tracking-widest text-sm">JSON EXPORT</div>
            <div className="text-[10px] text-gray-500">Raw Data Format</div>
          </div>
        </button>

        <button 
          onClick={handleDownloadCSV}
          className="flex items-center gap-3 px-6 py-4 bg-dark-800 border border-white/10 hover:border-green-500/50 hover:bg-green-500/10 text-white rounded transition-all group"
        >
          <FileSpreadsheet className="text-gray-400 group-hover:text-green-400" />
          <div className="text-left">
            <div className="font-bold tracking-widest text-sm">CSV EXPORT</div>
            <div className="text-[10px] text-gray-500">Excel / Spreadsheet</div>
          </div>
        </button>
      </div>
    </div>
  );
};