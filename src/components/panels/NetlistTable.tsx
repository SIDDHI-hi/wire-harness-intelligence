// ===================================================================
// NetlistTable.tsx — Sortable, filterable netlist data table
// Confidence color-coding: green ≥ 0.85, yellow ≥ 0.6, red < 0.6
// ===================================================================
import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpDown, Search, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { NetlistRow } from '../../mockData';

type SortKey = keyof NetlistRow;
type SortDir = 'asc' | 'desc';

export const NetlistTable: React.FC = () => {
  const { netlistRows, setPulsingIds, processingTimeMs } = useStore();
  const [sortKey, setSortKey] = useState<SortKey>('Wire_ID');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [filterText, setFilterText] = useState('');
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  // ── Sort & Filter ──
  const filteredAndSorted = useMemo(() => {
    let rows = [...netlistRows];

    // Filter
    if (filterText) {
      const lower = filterText.toLowerCase();
      rows = rows.filter(row =>
        Object.values(row).some(v =>
          String(v ?? '').toLowerCase().includes(lower)
        )
      );
    }

    // Sort
    rows.sort((a, b) => {
      const va = a[sortKey] ?? '';
      const vb = b[sortKey] ?? '';
      const cmp = typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb));
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return rows;
  }, [netlistRows, sortKey, sortDir, filterText]);

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const getConfidenceColor = (conf: number) => {
    if (conf >= 0.85) return 'text-emerald-400';
    if (conf >= 0.60) return 'text-amber-400';
    return 'text-red-400';
  };

  const getConfidenceBg = (conf: number) => {
    if (conf >= 0.85) return 'bg-emerald-500/10';
    if (conf >= 0.60) return 'bg-amber-500/10';
    return 'bg-red-500/10';
  };

  const getWireColorDot = (color: string | null) => {
    const colorMap: Record<string, string> = {
      'RED': '#ef4444', 'BLK': '#374151', 'WHT': '#d1d5db', 'GRN': '#22c55e',
      'BLU': '#3b82f6', 'YEL': '#eab308', 'ORG': '#f97316', 'VIO': '#8b5cf6',
      'BRN': '#78350f', 'PNK': '#ec4899',
    };
    const key = (color ?? '').split('/')[0];
    const hex = colorMap[key] || '#6b7280';
    return <span className="inline-block w-3 h-3 rounded-full mr-2 ring-1 ring-white/20" style={{ backgroundColor: hex }} />;
  };

  const SortIcon = ({ column }: { column: SortKey }) => (
    <span className="ml-1 opacity-50">
      {sortKey === column ? (
        sortDir === 'asc' ? <ChevronUp size={12} className="inline" /> : <ChevronDown size={12} className="inline" />
      ) : (
        <ArrowUpDown size={10} className="inline" />
      )}
    </span>
  );

  const columns: { key: SortKey; label: string; width?: string }[] = [
    { key: 'Wire_ID', label: 'Wire ID', width: 'w-20' },
    { key: 'From_Ref', label: 'From', width: 'w-28' },
    { key: 'From_Pin', label: 'Pin' },
    { key: 'To_Ref', label: 'To', width: 'w-28' },
    { key: 'To_Pin', label: 'Pin' },
    { key: 'Wire_Color', label: 'Color' },
    { key: 'Wire_Gauge', label: 'Gauge' },
    { key: 'Splice_Ref', label: 'Splice' },
    { key: 'confidence', label: 'Conf.' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col h-full glass-panel rounded-2xl overflow-hidden ring-1 ring-white/5 shadow-2xl"
    >
      {/* ── Header Bar ── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/5 bg-dark-900/60">
        <div className="flex items-center gap-3">
          <h3 className="text-xs font-semibold tracking-[0.2em] text-neon-amber uppercase font-mono">
            Netlist Data
          </h3>
          <span className="text-[10px] text-gray-500 font-mono">
            {filteredAndSorted.length} rows • {processingTimeMs.toFixed(0)}ms
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={filterText}
            onChange={e => setFilterText(e.target.value)}
            placeholder="Filter..."
            className="bg-dark-800/80 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-300 placeholder-gray-600 outline-none focus:border-neon-amber/50 focus:shadow-[0_0_8px_rgba(245,158,11,0.2)] transition-all w-48"
          />
        </div>
      </div>

      {/* ── Table ── */}
      <div className="flex-1 overflow-auto custom-scrollbar">
        <table className="w-full text-xs font-mono">
          <thead className="sticky top-0 z-10">
            <tr className="bg-dark-800/90 backdrop-blur-sm">
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className={`px-4 py-3 text-left text-[10px] font-semibold text-gray-400 uppercase tracking-[0.15em] cursor-pointer hover:text-neon-amber transition-colors select-none ${col.width || ''}`}
                >
                  {col.label}
                  <SortIcon column={col.key} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.03]">
            {filteredAndSorted.map((row, i) => (
              <motion.tr
                key={row.Wire_ID}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02, duration: 0.3 }}
                className={`transition-colors cursor-pointer ${
                  hoveredRow === row.Wire_ID
                    ? 'bg-neon-amber/5'
                    : 'hover:bg-white/[0.02]'
                }`}
                onMouseEnter={() => {
                  setHoveredRow(row.Wire_ID);
                  // Highlight corresponding components in 2D/3D viewers
                  const ids = [row.Wire_ID];
                  if (row.From_Ref) ids.push(row.From_Ref);
                  if (row.To_Ref) ids.push(row.To_Ref);
                  setPulsingIds(ids);
                }}
                onMouseLeave={() => {
                  setHoveredRow(null);
                  setPulsingIds([]);
                }}
              >
                <td className="px-4 py-2.5 text-neon-amber font-semibold">{row.Wire_ID}</td>
                <td className="px-4 py-2.5 text-gray-300">{row.From_Ref || '—'}</td>
                <td className="px-4 py-2.5 text-gray-500">{row.From_Pin || '—'}</td>
                <td className="px-4 py-2.5 text-gray-300">{row.To_Ref || '—'}</td>
                <td className="px-4 py-2.5 text-gray-500">{row.To_Pin || '—'}</td>
                <td className="px-4 py-2.5 text-gray-300">
                  <span className="flex items-center">
                    {getWireColorDot(row.Wire_Color)}
                    {row.Wire_Color || '—'}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-gray-400">{row.Wire_Gauge || '—'}</td>
                <td className="px-4 py-2.5 text-gray-400">{row.Splice_Ref || '—'}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider ${getConfidenceColor(row.confidence)} ${getConfidenceBg(row.confidence)}`}>
                    {(row.confidence * 100).toFixed(0)}%
                  </span>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
