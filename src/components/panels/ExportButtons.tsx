// ===================================================================
// ExportButtons.tsx — CSV, JSON & GLB download buttons
// ===================================================================
import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import { FileSpreadsheet, FileJson, Download, Box as BoxIcon, Loader2 } from 'lucide-react';
import { saveAs } from 'file-saver';
import { useStore } from '../../store/useStore';
import { generateHarnessGLB, downloadGLB } from '../../utils/glbGenerator';

export const ExportButtons: React.FC = () => {
  const {
    netlistRows, jobId, data,
    glbBlob, setGlbBlob, setGlbBlobUrl, setGlbStats,
    isGeneratingGLB, setIsGeneratingGLB,
  } = useStore();

  const exportCSV = () => {
    if (!netlistRows.length) return;

    // If backend is running, try to download from there for consistency
    if (jobId) {
      fetch(`http://localhost:8000/api/v1/export-csv/${jobId}`)
        .then(res => {
          if (res.ok) return res.blob();
          throw new Error('Backend CSV export failed');
        })
        .then(blob => {
          saveAs(blob, `netlist_${jobId}.csv`);
        })
        .catch(() => {
          // Fallback: generate CSV client-side
          _exportCSVClientSide();
        });
    } else {
      _exportCSVClientSide();
    }
  };

  const _exportCSVClientSide = () => {
    const headers = ['Wire_ID', 'From_Ref', 'From_Pin', 'To_Ref', 'To_Pin', 'Wire_Color', 'Wire_Gauge', 'Splice_Ref', 'confidence'];
    const csvLines = [headers.join(',')];
    for (const row of netlistRows) {
      const values = headers.map(h => String((row as any)[h] ?? ''));
      csvLines.push(values.join(','));
    }
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, `netlist_export_${Date.now()}.csv`);
  };

  const exportJSON = () => {
    if (!netlistRows.length) return;
    const blob = new Blob(
      [JSON.stringify(netlistRows, null, 2)],
      { type: 'application/json;charset=utf-8' }
    );
    saveAs(blob, `netlist_export_${Date.now()}.json`);
  };

  const exportGLB = useCallback(async () => {
    if (!netlistRows.length || isGeneratingGLB) return;

    // If we already have a blob, download it immediately
    if (glbBlob) {
      downloadGLB(glbBlob, `harness_${Date.now()}.glb`);
      return;
    }

    // Otherwise generate then download
    setIsGeneratingGLB(true);
    try {
      const result = await generateHarnessGLB(data, netlistRows);
      setGlbBlobUrl(result.blobUrl);
      setGlbBlob(result.blob);
      setGlbStats(result.stats);
      downloadGLB(result.blob, `harness_${Date.now()}.glb`);
    } catch (err) {
      console.error('GLB export failed:', err);
    } finally {
      setIsGeneratingGLB(false);
    }
  }, [netlistRows, data, glbBlob, isGeneratingGLB]);

  return (
    <div className="flex gap-2">
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={exportCSV}
        className="flex items-center gap-2 px-4 py-2 bg-dark-800/80 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs font-medium tracking-wide hover:bg-emerald-500/10 hover:border-emerald-500/40 transition-all group"
        title="Export as CSV"
      >
        <FileSpreadsheet size={14} className="group-hover:animate-bounce" />
        <span className="hidden sm:inline">CSV</span>
        <Download size={10} className="opacity-50" />
      </motion.button>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={exportJSON}
        className="flex items-center gap-2 px-4 py-2 bg-dark-800/80 border border-blue-500/20 rounded-lg text-blue-400 text-xs font-medium tracking-wide hover:bg-blue-500/10 hover:border-blue-500/40 transition-all group"
        title="Export as JSON"
      >
        <FileJson size={14} className="group-hover:animate-bounce" />
        <span className="hidden sm:inline">JSON</span>
        <Download size={10} className="opacity-50" />
      </motion.button>

      {/* GLB Export button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={exportGLB}
        disabled={isGeneratingGLB}
        className="flex items-center gap-2 px-4 py-2 bg-dark-800/80 border border-cyan-500/20 rounded-lg text-cyan-400 text-xs font-medium tracking-wide hover:bg-cyan-500/10 hover:border-cyan-500/40 transition-all group disabled:opacity-50"
        title="Export as 3D Model (.glb)"
      >
        {isGeneratingGLB ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <BoxIcon size={14} className="group-hover:animate-bounce" />
        )}
        <span className="hidden sm:inline">GLB</span>
        <Download size={10} className="opacity-50" />
      </motion.button>
    </div>
  );
};
