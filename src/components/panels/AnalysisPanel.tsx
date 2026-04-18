import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap, AlertTriangle, CheckCircle, XCircle,
  ChevronDown, ChevronUp, Cpu, Activity,
  Thermometer, BarChart2, Cable
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { runElectricalAnalysis } from '../../lib/electricalAnalysis';
import type { ComponentAnalysis, EdgeAnalysis, NodeLoad } from '../../lib/electricalAnalysis';

// ─── COLOR MAPS ────────────────────────────────────────────────────────────────

/** Status colors: FAILURE / WARNING / SAFE */
const statusColors = {
  FAILURE: { text: 'text-red-400',     badge: 'bg-red-500/20 text-red-400',     border: 'border-red-500/30',    bg: 'bg-red-500/10' },
  WARNING: { text: 'text-amber-400',   badge: 'bg-amber-500/20 text-amber-400', border: 'border-amber-500/30',  bg: 'bg-amber-500/10' },
  SAFE:    { text: 'text-emerald-400', badge: 'bg-emerald-500/20 text-emerald-400', border: 'border-emerald-500/20', bg: 'bg-emerald-500/5' },
};

/** Temperature level colors: HIGH / MEDIUM / LOW */
const tempColors = {
  HIGH:   { text: 'text-red-400',    badge: 'bg-red-500/20 text-red-400',    bar: '#ef4444', dot: 'bg-red-500' },
  MEDIUM: { text: 'text-amber-400',  badge: 'bg-amber-400/20 text-amber-400', bar: '#f59e0b', dot: 'bg-amber-400' },
  LOW:    { text: 'text-blue-400',   badge: 'bg-blue-500/20 text-blue-400',  bar: '#3b82f6', dot: 'bg-blue-500' },
};

// ─── ATOMS ────────────────────────────────────────────────────────────────────

const StatusIcon = ({ status, size = 14 }: { status: string; size?: number }) => {
  if (status === 'FAILURE') return <XCircle size={size} className="text-red-400 shrink-0" />;
  if (status === 'WARNING') return <AlertTriangle size={size} className="text-amber-400 shrink-0" />;
  return <CheckCircle size={size} className="text-emerald-400 shrink-0" />;
};

const StatusBadge = ({ status }: { status: string }) => {
  const c = statusColors[status as keyof typeof statusColors] || statusColors.SAFE;
  return (
    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest shrink-0 ${c.badge}`}>
      <StatusIcon status={status} size={9} /> {status}
    </span>
  );
};

const TempLevelBadge = ({ level }: { level: string }) => {
  const c = tempColors[level as keyof typeof tempColors] || tempColors.LOW;
  return (
    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest shrink-0 ${c.badge}`}>
      <Thermometer size={9} /> {level}
    </span>
  );
};

/** Animated fill bar showing temperature proportion vs max */
const TempBar = ({ temp, maxTemp, level }: { temp: number; maxTemp: number; level: string }) => {
  const pct = Math.min((temp / maxTemp) * 100, 100);
  const c   = tempColors[level as keyof typeof tempColors] || tempColors.LOW;
  return (
    <div className="flex items-center gap-2 w-full mt-1">
      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: c.bar }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>
      <span className={`text-[10px] font-mono w-14 text-right ${c.text}`}>{temp.toFixed(1)}°C</span>
    </div>
  );
};

// ─── COMPONENT ROW ─────────────────────────────────────────────────────────────
const ComponentRow = ({ comp }: { comp: ComponentAnalysis }) => {
  const [open, setOpen] = useState(false);
  const sc = statusColors[comp.status] || statusColors.SAFE;
  const tc = tempColors[comp.temperature_level] || tempColors.LOW;

  return (
    <motion.div layout className={`rounded-lg border ${sc.border} ${sc.bg} overflow-hidden mb-2`}>
      <button
        className="w-full flex items-center gap-2 p-3 text-left hover:bg-white/5 transition-colors"
        onClick={() => setOpen(v => !v)}
      >
        <Cpu size={13} className={tc.text} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white text-[11px] font-bold font-mono">{comp.id}</span>
            {comp.label !== comp.id && (
              <span className="text-gray-500 text-[10px] truncate">{comp.label}</span>
            )}
            {/* Degree badge */}
            <span className="bg-white/10 text-gray-400 text-[8px] px-1.5 py-0.5 rounded font-mono">
              ×{comp.degree} conn
            </span>
          </div>
          <TempBar temp={comp.temperature} maxTemp={comp.max_temp} level={comp.temperature_level} />
        </div>
        <div className="flex flex-col items-end gap-1">
          <TempLevelBadge level={comp.temperature_level} />
          <StatusBadge status={comp.status} />
        </div>
        {open ? <ChevronUp size={11} className="text-gray-500 shrink-0" /> : <ChevronDown size={11} className="text-gray-500 shrink-0" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3 pb-3 pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[10px] font-mono">
              {[
                ['Degree (connections)', `${comp.degree}`],
                ['Resistance', `${comp.resistance} Ω`],
                ['Node Current (I=I_s×deg)', `${comp.current} A`],
                ['Power (P=I²R)', `${comp.power} W`],
                ['Temperature', `${comp.temperature}°C`],
                ['Max Current', `${comp.max_current} A`],
                ['Max Temp', `${comp.max_temp}°C`],
              ].map(([k, v]) => (
                <div key={k} className="bg-black/30 rounded p-2">
                  <div className="text-gray-600 uppercase tracking-widest mb-1">{k}</div>
                  <div className="text-white font-semibold">{v}</div>
                </div>
              ))}
              {comp.connections.length > 0 && (
                <div className="col-span-2 bg-black/30 rounded p-2">
                  <div className="text-gray-600 uppercase tracking-widest mb-1">Connected Nodes</div>
                  <div className="flex flex-wrap gap-1">
                    {comp.connections.map(cid => (
                      <span key={cid} className="bg-white/10 text-gray-300 px-2 py-0.5 rounded text-[9px]">{cid}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ─── EDGE ROW ─────────────────────────────────────────────────────────────────
const EdgeRow = ({ edge }: { edge: EdgeAnalysis }) => {
  const tc = tempColors[edge.temperature_level] || tempColors.LOW;
  const sc = statusColors[edge.status] || statusColors.SAFE;

  // Resolve a CSS-safe color for the wire dot
  const wireColorStyle = (edge.wire_color && edge.wire_color !== 'Unknown')
    ? { backgroundColor: edge.wire_color.toLowerCase() }
    : { backgroundColor: '#6b7280' };

  return (
    <div className={`rounded-lg border ${sc.border} ${sc.bg} p-3 mb-2`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {/* From → To */}
        <div className="flex items-center gap-2">
          <Cable size={12} className={tc.text} />
          <span className="text-white text-[10px] font-mono font-semibold">{edge.from}</span>
          <span className="text-gray-500 text-[10px]">→</span>
          <span className="text-white text-[10px] font-mono font-semibold">{edge.to}</span>
          {/* Wire color dot */}
          <div className="w-2 h-2 rounded-full shrink-0" style={wireColorStyle} title={edge.wire_color} />
          <span className="text-gray-500 text-[9px]">{edge.wire_color}</span>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-1.5">
          <TempLevelBadge level={edge.temperature_level} />
          <StatusBadge status={edge.status} />
        </div>
      </div>

      {/* Stats row */}
      <div className="mt-2 grid grid-cols-3 gap-2 text-[9px] font-mono">
        {[
          ['Current', `${edge.current} A`],
          ['Power (P=I²R)', `${edge.power} W`],
          ['Temp', `${edge.temperature}°C`],
        ].map(([k, v]) => (
          <div key={k} className="bg-black/30 rounded p-1.5">
            <div className="text-gray-600 uppercase tracking-widest">{k}</div>
            <div className={`font-bold mt-0.5 ${tc.text}`}>{v}</div>
          </div>
        ))}
      </div>
      {/* Temperature bar */}
      <TempBar temp={edge.temperature} maxTemp={100} level={edge.temperature_level} />
    </div>
  );
};

// ─── NODE LOAD ROW ─────────────────────────────────────────────────────────────
const NodeLoadRow = ({ node }: { node: NodeLoad }) => {
  const sc = statusColors[node.status] || statusColors.SAFE;
  return (
    <div className={`flex items-center justify-between p-2.5 rounded-lg border ${sc.border} ${sc.bg} mb-1.5`}>
      <div className="flex items-center gap-2">
        <Activity size={12} className={sc.text} />
        <div>
          <span className="text-white text-[10px] font-mono font-semibold">{node.node_id}</span>
          {node.label !== node.node_id && (
            <span className="text-gray-500 text-[9px] ml-2">{node.label}</span>
          )}
          <div className="text-gray-600 text-[9px]">degree: {node.degree} · I = {node.total_current} A</div>
        </div>
      </div>
      <StatusBadge status={node.status} />
    </div>
  );
};

// ─── SUMMARY CARD ──────────────────────────────────────────────────────────────
const Card = ({ label, value, unit, Icon, color }: { label: string; value: string | number; unit: string; Icon: any; color: string }) => (
  <div className="flex-1 min-w-0 bg-black/40 rounded-lg border border-white/10 p-3">
    <div className="flex items-center gap-1.5 mb-1">
      <Icon size={11} className={color} />
      <span className="text-gray-500 text-[9px] uppercase tracking-widest">{label}</span>
    </div>
    <div className="flex items-end gap-1">
      <span className={`text-lg font-bold font-mono ${color}`}>{value}</span>
      <span className="text-gray-600 text-[10px] mb-0.5">{unit}</span>
    </div>
  </div>
);

// ─── MAIN PANEL ────────────────────────────────────────────────────────────────
type Section = 'nodes' | 'edges' | 'loads';

export const AnalysisPanel: React.FC = () => {
  const { data, analysisResult, setAnalysisResult, analysisVoltage, setAnalysisVoltage } = useStore();
  const [isLoading, setIsLoading]   = useState(false);
  const [section, setSection]       = useState<Section>('nodes');
  const [error, setError]           = useState<string | null>(null);

  const runAnalysis = useCallback(async () => {
    if (!data) { setError('No netlist loaded — upload a schematic first.'); return; }
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('http://localhost:8000/api/analyze', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...data, voltage: analysisVoltage }),
      });
      if (res.ok) {
        const result = await res.json();
        if (result.error) throw new Error(result.error);
        setAnalysisResult(result);
        return;
      }
      throw new Error('Backend offline');
    } catch {
      // Fallback to in-browser TypeScript engine
      try {
        const result = runElectricalAnalysis(data, analysisVoltage);
        setAnalysisResult(result);
      } catch (e: any) {
        setError(`Analysis failed: ${e.message}`);
      }
    } finally {
      setIsLoading(false);
    }
  }, [data, analysisVoltage, setAnalysisResult]);

  const s = analysisResult?.summary;
  const oc = s ? (statusColors[s.overall_status as keyof typeof statusColors] || statusColors.SAFE) : null;

  return (
    <div className="absolute inset-0 flex flex-col bg-[#050505] overflow-hidden font-mono" id="analysis-panel">

      {/* ── CONTROLS ────────────────────────────────────────────────────────── */}
      <div className="shrink-0 p-4 border-b border-white/10 space-y-3">

        {/* Voltage slider */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="flex items-center gap-1.5 text-[10px] text-gray-400 uppercase tracking-widest">
              <Zap size={10} className="text-[#00E5FF]" /> Source Voltage
            </label>
            <span className="text-[#00E5FF] font-bold">{analysisVoltage} V</span>
          </div>
          <input
            id="voltage-slider"
            type="range" min={1} max={48} step={0.5}
            value={analysisVoltage}
            onChange={e => setAnalysisVoltage(parseFloat(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
            style={{ background: `linear-gradient(to right,#00E5FF ${(analysisVoltage/48)*100}%,#1f1f1f ${(analysisVoltage/48)*100}%)` }}
          />
          <div className="flex justify-between text-[9px] text-gray-700 mt-1">
            <span>1V</span><span>12V</span><span>24V</span><span>48V</span>
          </div>
        </div>

        {/* Physics legend */}
        <div className="flex gap-2 text-[9px] text-gray-600">
          <span className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${tempColors.HIGH.dot}`} />HIGH &gt;70°C</span>
          <span className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${tempColors.MEDIUM.dot}`} />MED &gt;35°C</span>
          <span className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${tempColors.LOW.dot}`} />LOW ≤35°C</span>
        </div>

        {/* Run button */}
        <motion.button
          id="run-analysis-btn"
          onClick={runAnalysis}
          disabled={isLoading || !data}
          whileTap={{ scale: 0.97 }}
          className={`w-full py-2.5 rounded-lg font-bold text-[11px] tracking-widest uppercase flex items-center justify-center gap-2 transition-all
            ${!data
              ? 'bg-white/5 text-gray-600 cursor-not-allowed'
              : 'bg-gradient-to-r from-[#00E5FF]/80 to-[#0070ff]/80 text-black hover:from-[#00E5FF] hover:to-[#0070ff] shadow-[0_0_20px_rgba(0,229,255,0.2)]'}`}
        >
          {isLoading
            ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}><Zap size={14} /></motion.div>
            : <Zap size={14} />}
          {isLoading ? 'Analyzing…' : 'Run Analysis'}
        </motion.button>

        {error && (
          <div className="text-red-400 text-[10px] bg-red-500/10 border border-red-500/20 rounded p-2">{error}</div>
        )}
      </div>

      {/* ── RESULTS ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <AnimatePresence>
          {analysisResult && s && (
            <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">

              {/* Overall status banner */}
              <div className={`rounded-lg border ${oc?.border} ${oc?.bg} p-3 flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <StatusIcon status={s.overall_status} size={18} />
                  <div>
                    <div className={`font-bold text-sm ${oc?.text}`}>{s.overall_status}</div>
                    <div className="text-gray-500 text-[9px] uppercase tracking-widest">Overall Circuit Status</div>
                  </div>
                </div>
                <div className="text-right text-[9px] space-y-0.5">
                  <div><span className="text-red-400">●</span> {s.failure_count} Failures</div>
                  <div><span className="text-amber-400">●</span> {s.warning_count} Warnings</div>
                  <div><span className="text-emerald-400">●</span> {s.safe_count} Safe</div>
                </div>
              </div>

              {/* Summary cards row 1 */}
              <div className="flex gap-2">
                <Card label="Voltage"  value={s.voltage}           unit="V" Icon={Zap}       color="text-[#00E5FF]" />
                <Card label="Total R"  value={s.total_resistance}  unit="Ω" Icon={BarChart2}  color="text-purple-400" />
              </div>
              {/* Summary cards row 2 */}
              <div className="flex gap-2">
                <Card label="I (series)" value={s.total_current}       unit="A" Icon={Activity}   color="text-amber-400" />
                <Card label="Total P"    value={s.total_power.toFixed(2)} unit="W" Icon={Thermometer} color="text-orange-400" />
              </div>

              {/* Physics formula hint */}
              <div className="bg-white/3 border border-white/5 rounded-lg p-2 text-[9px] text-gray-600 leading-relaxed space-y-0.5">
                <div><span className="text-gray-500">I_series</span> = V / R_total &nbsp;·&nbsp; <span className="text-gray-500">I_node</span> = I_series × degree</div>
                <div><span className="text-gray-500">P</span> = I² × R &nbsp;·&nbsp; <span className="text-gray-500">T</span> = 25 + P × k_thermal</div>
              </div>

              {/* Section tabs */}
              <div className="flex border border-white/10 rounded-lg overflow-hidden">
                {([
                  { key: 'nodes', label: `Nodes (${s.component_count})`, Icon: Cpu },
                  { key: 'edges', label: `Edges (${s.edge_count ?? (analysisResult.edges?.length ?? 0)})`, Icon: Cable },
                  { key: 'loads', label: 'Loads', Icon: Activity },
                ] as Array<{ key: Section; label: string; Icon: any }>).map(tab => (
                  <button
                    key={tab.key}
                    id={`analysis-tab-${tab.key}`}
                    onClick={() => setSection(tab.key)}
                    className={`flex-1 py-2 flex items-center justify-center gap-1 text-[9px] uppercase tracking-widest font-bold transition-all
                      ${section === tab.key
                        ? 'bg-[#00E5FF]/10 text-[#00E5FF] border-b-2 border-[#00E5FF]'
                        : 'text-gray-600 hover:bg-white/5 hover:text-gray-400'}`}
                  >
                    <tab.Icon size={10} />{tab.label}
                  </button>
                ))}
              </div>

              {/* ── Nodes / Components ── */}
              {section === 'nodes' && (
                <div>
                  {analysisResult.components.map(c => <ComponentRow key={c.id} comp={c} />)}
                </div>
              )}

              {/* ── Edges / Wires ── */}
              {section === 'edges' && (
                <div>
                  {(analysisResult.edges || []).length === 0 ? (
                    <div className="text-center text-gray-600 text-[11px] py-8">
                      No connections found in netlist.
                    </div>
                  ) : (
                    (analysisResult.edges || []).map((e, i) => (
                      <EdgeRow key={`${e.from}-${e.to}-${i}`} edge={e} />
                    ))
                  )}
                </div>
              )}

              {/* ── Node Loads ── */}
              {section === 'loads' && (
                <div>
                  {analysisResult.node_loads.map(n => <NodeLoadRow key={n.node_id} node={n} />)}
                </div>
              )}

            </motion.div>
          )}

          {/* Empty state */}
          {!analysisResult && !isLoading && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-52 text-center gap-3"
            >
              <div className="w-16 h-16 rounded-full bg-[#00E5FF]/5 border border-[#00E5FF]/20 flex items-center justify-center">
                <Zap size={28} className="text-[#00E5FF]/30" />
              </div>
              <p className="text-gray-600 text-[11px] max-w-[200px] leading-relaxed">
                Set voltage and click <span className="text-gray-400 font-bold">Run Analysis</span> to compute
                current (Kirchhoff), power (P=I²R), temperature &amp; heat levels for every node and wire.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
