import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingDown, Shield, Clock, ChevronDown, ChevronUp,
  Cpu, Cable, AlertOctagon, AlertTriangle, CheckCircle,
  Zap, ThumbsUp, Wrench, XCircle, Activity,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { TTFCategory } from '../../lib/electricalAnalysis';

// ─── TYPES ────────────────────────────────────────────────────────────────────

interface PredItem {
  id: string;
  label: string;
  kind: 'NODE' | 'EDGE';
  ttf_hours: number;
  ttf_label: string;
  ttf_category: TTFCategory;
  primary_risk: string;
  actions: string[];
  temperature: number;
  temperature_level: string;
  current: number;
  status: string;
}

// ─── URGENCY CONFIG ───────────────────────────────────────────────────────────

const urgency: Record<TTFCategory, {
  Icon: any; color: string; bg: string; border: string; badge: string; glow: string; label: string;
}> = {
  IMMEDIATE: {
    Icon: XCircle,
    color:  'text-red-400',
    bg:     'bg-red-500/10',
    border: 'border-red-500/40',
    badge:  'bg-red-500/20 text-red-400',
    glow:   'shadow-[0_0_12px_rgba(239,68,68,0.3)]',
    label:  'IMMEDIATE',
  },
  CRITICAL: {
    Icon: AlertOctagon,
    color:  'text-orange-400',
    bg:     'bg-orange-500/10',
    border: 'border-orange-500/35',
    badge:  'bg-orange-500/20 text-orange-400',
    glow:   'shadow-[0_0_10px_rgba(249,115,22,0.2)]',
    label:  'CRITICAL',
  },
  WARNING: {
    Icon: AlertTriangle,
    color:  'text-amber-400',
    bg:     'bg-amber-500/8',
    border: 'border-amber-500/25',
    badge:  'bg-amber-500/20 text-amber-400',
    glow:   '',
    label:  'WARNING',
  },
  STABLE: {
    Icon: CheckCircle,
    color:  'text-emerald-400',
    bg:     'bg-emerald-500/5',
    border: 'border-emerald-500/20',
    badge:  'bg-emerald-500/20 text-emerald-400',
    glow:   '',
    label:  'STABLE',
  },
};

// ─── ACTION ICON PICKER ────────────────────────────────────────────────────────
const actionIcon = (text: string, cat: TTFCategory) => {
  const t = text.toLowerCase();
  if (t.includes('de-energize') || t.includes('shutdown') || t.includes('halt'))
    return <XCircle size={11} className="text-red-400 shrink-0 mt-0.5" />;
  if (t.includes('replace') || t.includes('upgrade') || t.includes('higher-rated'))
    return <Wrench size={11} className="text-orange-400 shrink-0 mt-0.5" />;
  if (t.includes('schedule') || t.includes('monitor') || t.includes('next inspection'))
    return <Clock size={11} className="text-blue-400 shrink-0 mt-0.5" />;
  if (t.includes('no immediate'))
    return <ThumbsUp size={11} className="text-emerald-400 shrink-0 mt-0.5" />;
  const c = urgency[cat];
  return <c.Icon size={11} className={`${c.color} shrink-0 mt-0.5`} />;
};

// ─── URGENCY SUMMARY CARD ─────────────────────────────────────────────────────
const UrgencyCard = ({ cat, count, active, onClick }: {
  cat: TTFCategory; count: number; active: boolean; onClick: () => void;
}) => {
  const c = urgency[cat];
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={`flex-1 rounded-lg border p-2 flex flex-col items-center gap-1 transition-all
        ${active ? `${c.border} ${c.bg} ${c.glow}` : 'border-white/10 bg-black/20 hover:bg-white/5'}`}
    >
      <c.Icon size={16} className={active ? c.color : 'text-gray-600'} />
      <span className={`text-xl font-bold font-mono ${active ? c.color : 'text-gray-500'}`}>{count}</span>
      <span className={`text-[8px] uppercase tracking-widest ${active ? c.color : 'text-gray-700'}`}>{cat}</span>
    </motion.button>
  );
};

// ─── PREDICTION CARD ──────────────────────────────────────────────────────────
const PredCard = ({ item, index }: { item: PredItem; index: number }) => {
  const c = urgency[item.ttf_category];
  // Auto-expand IMMEDIATE and CRITICAL cards
  const [open, setOpen] = useState(
    item.ttf_category === 'IMMEDIATE' || item.ttf_category === 'CRITICAL',
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className={`rounded-xl border ${c.border} ${c.bg} ${c.glow} overflow-hidden mb-2`}
    >
      {/* Card header */}
      <button
        className="w-full flex items-center gap-3 p-3 text-left hover:bg-white/5 transition-colors"
        onClick={() => setOpen(v => !v)}
      >
        {/* Urgency icon */}
        <div className={`shrink-0 w-9 h-9 rounded-lg ${c.bg} border ${c.border} flex items-center justify-center`}>
          <c.Icon size={18} className={c.color} />
        </div>

        {/* Info block */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Kind badge */}
            <span className="flex items-center gap-1 bg-white/10 text-gray-400 text-[8px] uppercase tracking-widest px-1.5 py-0.5 rounded font-bold">
              {item.kind === 'NODE' ? <Cpu size={8} /> : <Cable size={8} />}
              {item.kind}
            </span>
            <span className="text-white text-[11px] font-bold font-mono truncate">{item.id}</span>
          </div>

          {/* Risk + TTF */}
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className={`text-[9px] font-semibold ${c.color}`}>
              {item.primary_risk !== 'None' ? `⚡ ${item.primary_risk}` : '✅ No Risk Detected'}
            </span>
            <span className="text-gray-600 text-[9px]">·</span>
            <span className={`text-[9px] font-mono ${c.color}`}>
              TTF: {item.ttf_label}
            </span>
          </div>
        </div>

        {/* Urgency badge + chevron */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest ${c.badge}`}>
            {item.ttf_category}
          </span>
          {open
            ? <ChevronUp size={11} className="text-gray-600" />
            : <ChevronDown size={11} className="text-gray-600" />}
        </div>
      </button>

      {/* Expandable: metrics + actions */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-0 border-t border-white/10">

              {/* Quick metrics */}
              <div className="grid grid-cols-3 gap-2 my-3 text-[9px] font-mono">
                {[
                  ['Temp', `${item.temperature.toFixed(1)}°C`, item.temperature_level === 'HIGH' ? 'text-red-400' : item.temperature_level === 'MEDIUM' ? 'text-amber-400' : 'text-blue-400'],
                  ['Current', `${item.current} A`, c.color],
                  ['Status', item.status, item.status === 'FAILURE' ? 'text-red-400' : item.status === 'WARNING' ? 'text-amber-400' : 'text-emerald-400'],
                ].map(([k, v, col]) => (
                  <div key={k} className="bg-black/30 rounded p-2">
                    <div className="text-gray-600 uppercase tracking-widest">{k}</div>
                    <div className={`font-bold mt-0.5 ${col}`}>{v}</div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="space-y-1.5">
                <div className="text-[9px] uppercase tracking-widest text-gray-600 mb-2 flex items-center gap-1.5">
                  <Wrench size={9} />
                  Recommended Actions ({item.actions.length})
                </div>
                {item.actions.map((action, i) => (
                  <div key={i} className="flex items-start gap-2 bg-black/20 rounded p-2">
                    {actionIcon(action, item.ttf_category)}
                    <span className="text-gray-300 text-[9px] leading-relaxed">{action}</span>
                  </div>
                ))}
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── MAIN PANEL ────────────────────────────────────────────────────────────────
type FilterCat = 'ALL' | TTFCategory;

export const PredictionPanel: React.FC = () => {
  const { analysisResult } = useStore();
  const [filter, setFilter] = useState<FilterCat>('ALL');

  // Build unified sorted priority queue
  const allItems = useMemo<PredItem[]>(() => {
    if (!analysisResult) return [];

    const nodeItems: PredItem[] = (analysisResult.components || [])
      .filter((c: any) => c.prediction)
      .map((c: any) => ({
        id:                c.id,
        label:             c.label,
        kind:              'NODE' as const,
        ttf_hours:         c.prediction.ttf_hours,
        ttf_label:         c.prediction.ttf_label,
        ttf_category:      c.prediction.ttf_category as TTFCategory,
        primary_risk:      c.prediction.primary_risk,
        actions:           c.prediction.actions || [],
        temperature:       c.temperature,
        temperature_level: c.temperature_level,
        current:           c.current,
        status:            c.status,
      }));

    const edgeItems: PredItem[] = (analysisResult.edges || [])
      .filter((e: any) => e.prediction)
      .map((e: any) => ({
        id:                `${e.from}→${e.to}`,
        label:             `${e.from} → ${e.to}`,
        kind:              'EDGE' as const,
        ttf_hours:         e.prediction.ttf_hours,
        ttf_label:         e.prediction.ttf_label,
        ttf_category:      e.prediction.ttf_category as TTFCategory,
        primary_risk:      e.prediction.primary_risk,
        actions:           e.prediction.actions || [],
        temperature:       e.temperature,
        temperature_level: e.temperature_level,
        current:           e.current,
        status:            e.status,
      }));

    const all = [...nodeItems, ...edgeItems];
    // Sort by urgency category, then TTF ascending
    const order: Record<string, number> = { IMMEDIATE: 0, CRITICAL: 1, WARNING: 2, STABLE: 3 };
    return all.sort((a, b) => {
      const d = order[a.ttf_category] - order[b.ttf_category];
      return d !== 0 ? d : a.ttf_hours - b.ttf_hours;
    });
  }, [analysisResult]);

  // Category counts
  const counts = useMemo(() => ({
    IMMEDIATE: allItems.filter(i => i.ttf_category === 'IMMEDIATE').length,
    CRITICAL:  allItems.filter(i => i.ttf_category === 'CRITICAL').length,
    WARNING:   allItems.filter(i => i.ttf_category === 'WARNING').length,
    STABLE:    allItems.filter(i => i.ttf_category === 'STABLE').length,
  }), [allItems]);

  const visible = filter === 'ALL' ? allItems : allItems.filter(i => i.ttf_category === filter);

  // ── Empty state ─────────────────────────────────────────────────────────────
  if (!analysisResult) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center font-mono text-center gap-4 p-6">
        <div className="w-20 h-20 rounded-full bg-purple-500/5 border border-purple-500/20 flex items-center justify-center">
          <Shield size={36} className="text-purple-400/30" />
        </div>
        <p className="text-gray-600 text-[11px] max-w-[220px] leading-relaxed">
          Run an analysis first in the <span className="text-gray-400 font-bold">⚡ Analysis</span> tab
          to generate time-to-failure predictions and maintenance recommendations.
        </p>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col bg-[#050505] overflow-hidden font-mono">

      {/* ── HEADER: urgency dashboard ──────────────────────────────────────── */}
      <div className="shrink-0 p-4 border-b border-white/10 space-y-3">

        {/* Title */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingDown size={14} className="text-purple-400" />
            <span className="text-[10px] text-gray-400 uppercase tracking-widest">Failure Forecast</span>
          </div>
          <span className="text-[9px] text-gray-600">{allItems.length} items · sorted by urgency</span>
        </div>

        {/* Urgency summary cards — also act as filters */}
        <div className="flex gap-1.5">
          {(['IMMEDIATE', 'CRITICAL', 'WARNING', 'STABLE'] as TTFCategory[]).map(cat => (
            <UrgencyCard
              key={cat}
              cat={cat}
              count={counts[cat]}
              active={filter === cat}
              onClick={() => setFilter(prev => prev === cat ? 'ALL' : cat)}
            />
          ))}
        </div>

        {filter !== 'ALL' && (
          <button
            onClick={() => setFilter('ALL')}
            className="text-[9px] text-gray-600 hover:text-gray-400 transition-colors underline underline-offset-2"
          >
            Clear filter — show all {allItems.length} items
          </button>
        )}
      </div>

      {/* ── PRIORITY QUEUE ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-4">

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center gap-2">
            <Activity size={24} className="text-gray-700" />
            <p className="text-gray-600 text-[11px]">No items in this category.</p>
          </div>
        ) : (
          <AnimatePresence>
            {visible.map((item, i) => (
              <PredCard key={`${item.kind}-${item.id}-${i}`} item={item} index={i} />
            ))}
          </AnimatePresence>
        )}

        {/* Maintenance summary footer */}
        {allItems.length > 0 && filter === 'ALL' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-4 rounded-xl border border-purple-500/20 bg-purple-500/5 p-3 space-y-2"
          >
            <div className="flex items-center gap-2 text-purple-400 text-[10px] font-bold uppercase tracking-widest">
              <Zap size={11} />
              Maintenance Schedule Summary
            </div>
            <div className="space-y-1 text-[9px] font-mono">
              {counts.IMMEDIATE > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                  <span className="text-red-400 font-bold">Do now:</span>
                  <span className="text-gray-400">{counts.IMMEDIATE} item(s) require immediate intervention</span>
                </div>
              )}
              {counts.CRITICAL > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                  <span className="text-orange-400 font-bold">Do soon:</span>
                  <span className="text-gray-400">{counts.CRITICAL} item(s) at risk within 50 hours</span>
                </div>
              )}
              {counts.WARNING > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-amber-400 font-bold">Schedule:</span>
                  <span className="text-gray-400">{counts.WARNING} item(s) need maintenance within 500 hours</span>
                </div>
              )}
              {counts.STABLE > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-emerald-400 font-bold">Routine:</span>
                  <span className="text-gray-400">{counts.STABLE} item(s) operating within safe parameters</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
