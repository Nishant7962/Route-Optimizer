import React, { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell,
  Tooltip as RTooltip,
} from "recharts";
import { TrendingDown, Hash, Clock, Zap, RefreshCw } from "lucide-react";

const TRUCK_COLORS = ["#F59E0B", "#60A5FA", "#F87171", "#A78BFA", "#34D399", "#F472B6"];

function LiveBadge() {
  const [on, setOn] = useState(true);
  useEffect(() => { const id = setInterval(() => setOn(o => !o), 1400); return () => clearInterval(id); }, []);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(16,185,129,0.12)", borderRadius: 20, padding: "3px 9px", border: "1px solid rgba(16,185,129,0.25)" }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: on ? "#10B981" : "#065f46", boxShadow: on ? "0 0 6px #10B981" : "none", transition: "all 0.4s" }} />
      <span style={{ color: "#10B981", fontSize: 11, fontWeight: 600 }}>Live</span>
    </div>
  );
}

function CircularProgress({ pct, color }: { pct: number; color: string }) {
  const r = 26, c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <svg width="68" height="68" viewBox="0 0 68 68" style={{ transform: "rotate(-90deg)" }}>
      <title>Efficiency: {pct}%</title>
      <circle cx="34" cy="34" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
      <circle cx="34" cy="34" r={r} fill="none" stroke={color} strokeWidth="5"
        strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 1s ease", filter: `drop-shadow(0 0 4px ${color}66)` }} />
    </svg>
  );
}

function StatCard({ icon, label, value, sub, color, flash, unit }: {
  icon: React.ReactNode; label: string; value: string; sub: React.ReactNode; color: string; flash?: boolean; unit?: string;
}) {
  return (
    <div className={flash ? "flash-card" : ""}
      style={{ background: "#1A1D27", borderRadius: 10, padding: "12px 13px", border: "1px solid rgba(255,255,255,0.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)", flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <div style={{ padding: 5, background: `${color}18`, borderRadius: 6, display: "flex" }}>{icon}</div>
        <span style={{ color: "#6B7280", fontSize: 11, fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 6 }}>
        <span style={{ color, fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{value}</span>
        {unit && <span style={{ color: `${color}99`, fontSize: 12, fontWeight: 500 }}>{unit}</span>}
      </div>
      <div style={{ color: "#6B7280", fontSize: 10.5 }}>{sub}</div>
    </div>
  );
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ background: "#222536", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 7, padding: "7px 11px" }}>
      <span style={{ color: d.color, fontSize: 12, fontWeight: 600 }}>{d.name}: </span>
      <span style={{ color: "#E5E7EB", fontSize: 12 }}>{d.km} km</span>
    </div>
  );
};

interface RightPanelProps {
  isOptimizing: boolean;
  analytics?: any;
  routes?: any[];
  progressPercent?: number;
  progressMessage?: string;
}

export function RightPanel({ isOptimizing, analytics, routes, progressPercent = 0, progressMessage = "" }: RightPanelProps) {
  const [animated, setAnimated] = useState(false);
  useEffect(() => { const id = setTimeout(() => setAnimated(true), 800); return () => clearTimeout(id); }, []);

  // Derive chart data from real routes or fallback to demo
  const chartData = routes && routes.length > 0
    ? routes.map((r: any, i: number) => ({
        name: `T${r.truckId}`,
        km: parseFloat(r.totalDistanceKm?.toFixed(1) ?? "0"),
        color: TRUCK_COLORS[r.truckId - 1] || "#888",
      }))
    : [
        { name: "T1", km: 48.2, color: "#F59E0B" },
        { name: "T2", km: 52.7, color: "#60A5FA" },
        { name: "T3", km: 41.4, color: "#F87171" },
      ];

  const totalDist  = analytics?.totalDistanceKm         ?? 142.3;
  const totalStops = analytics?.totalStops              ?? 12;
  const estTimeMin = analytics?.estimatedTimeMinutes     ?? 272;
  const efficiency = analytics?.efficiencyPercent        ?? 87;
  const savedKm    = analytics?.distanceSavedKm          ?? 42.5;
  const savedMin   = analytics?.timeSavedMinutes         ?? 52;
  const unoptDist  = analytics?.unoptimizedDistanceKm    ?? 184.8;
  const pctSaved   = unoptDist > 0 ? Math.round((savedKm / unoptDist) * 100) : 23;

  const stopDist = routes && routes.length > 0 ? routes.map((r: any, i: number) => ({
    col: TRUCK_COLORS[r.truckId - 1] || "#888",
    lbl: `T${r.truckId}: ${r.stopSequence?.length ?? 0}`,
    stops: r.stopSequence?.length ?? 0,
  })) : [
    { col: "#F59E0B", lbl: "T1: 4", stops: 4 },
    { col: "#60A5FA", lbl: "T2: 4", stops: 4 },
    { col: "#F87171", lbl: "T3: 4", stops: 4 },
  ];
  const totalStopCount = stopDist.reduce((s: number, d: any) => s + d.stops, 0);

  const timeHrs = Math.floor(estTimeMin / 60);
  const timeMins = estTimeMin % 60;
  const timeStr = `${timeHrs}h ${timeMins}m`;

  const optimizedPct   = unoptDist > 0 ? Math.min(100, Math.round((totalDist / Math.max(unoptDist, totalDist)) * 100)) : 71;
  const unoptimizedPct = 100;

  return (
    <div style={{ width: 300, minWidth: 300, background: "#0F1117", borderLeft: "1px solid rgba(255,255,255,0.08)", display: "flex", flexDirection: "column", height: "100%", fontFamily: "Inter, sans-serif" }}>
      <div style={{ padding: "18px 16px 14px", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ color: "#FFF", fontSize: 15, fontWeight: 600, margin: 0 }}>Route Analytics</h2>
          <p style={{ color: "#6B7280", fontSize: 11, margin: 0, marginTop: 2 }}>Real-time performance</p>
        </div>
        <LiveBadge />
      </div>

      <div className="ro-scroll" style={{ flex: 1, overflowY: "auto", padding: "14px 12px", display: "flex", flexDirection: "column", gap: 12 }}>

        {isOptimizing ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[0,1,2,3].map(i => <div key={i} className="shimmer-card" style={{ borderRadius: 10, height: 90 }} />)}
            </div>
            <div style={{ background: "#1A1D27", borderRadius: 10, padding: "12px 13px" }}>
              <div style={{ color: "#9CA3AF", fontSize: 11.5, marginBottom: 8, fontWeight: 500 }}>{progressMessage || "Optimizing routes..."}</div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${progressPercent}%`, background: "#00D4AA", borderRadius: 3, transition: "width 0.6s ease", boxShadow: "0 0 8px rgba(0,212,170,0.5)" }} />
              </div>
              <div style={{ color: "#6B7280", fontSize: 10, marginTop: 5 }}>{progressPercent}% complete</div>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <StatCard
              flash icon={<TrendingDown size={13} color="#00D4AA" strokeWidth={1.5} />}
              label="Distance" value={totalDist.toFixed(1)} unit="km" color="#00D4AA"
              sub={<span style={{ color: "#10B981" }}>↓ {pctSaved}% vs unoptimized</span>}
            />
            <StatCard
              icon={<Hash size={13} color="#F59E0B" strokeWidth={1.5} />}
              label="Stops" value={String(totalStops)} color="#F59E0B"
              sub={`Across ${chartData.length} trucks`}
            />
            <StatCard
              icon={<Clock size={13} color="#E5E7EB" strokeWidth={1.5} />}
              label="Est. Time" value={timeStr} color="#E5E7EB"
              sub={`Avg. ${Math.ceil(estTimeMin / Math.max(1, chartData.length))}m/truck`}
            />
            <div style={{ background: "#1A1D27", borderRadius: 10, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.07)", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5, alignSelf: "flex-start", marginBottom: 4 }}>
                <div style={{ padding: 5, background: "#00D4AA18", borderRadius: 6, display: "flex" }}><Zap size={13} color="#00D4AA" strokeWidth={1.5} /></div>
                <span style={{ color: "#6B7280", fontSize: 11, fontWeight: 500 }}>Efficiency</span>
              </div>
              <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CircularProgress pct={animated ? efficiency : 0} color="#00D4AA" />
                <span style={{ position: "absolute", color: "#00D4AA", fontSize: 14, fontWeight: 700 }}>{efficiency}%</span>
              </div>
              <span style={{ color: "#6B7280", fontSize: 9.5, marginTop: -2 }}>+12% vs last run</span>
            </div>
          </div>
        )}

        {/* Chart */}
        <div style={{ background: "#1A1D27", borderRadius: 10, padding: "12px 10px 8px", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <span style={{ color: "#E5E7EB", fontSize: 12, fontWeight: 600 }}>Distance per Truck</span>
            <span style={{ color: "#6B7280", fontSize: 10.5 }}>km</span>
          </div>
          {isOptimizing
            ? <div className="shimmer-card" style={{ height: 100, borderRadius: 6 }} />
            : (
              <ResponsiveContainer width="100%" height={100}>
                <BarChart data={chartData} barCategoryGap="30%">
                  <XAxis dataKey="name" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#6B7280", fontSize: 10 }} axisLine={false} tickLine={false} width={28} />
                  <RTooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="km" radius={[4, 4, 0, 0]}>
                    {chartData.map((e: any, i: number) => <Cell key={i} fill={e.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
        </div>

        {/* Stop Distribution */}
        <div style={{ background: "#1A1D27", borderRadius: 10, padding: "12px 13px", border: "1px solid rgba(255,255,255,0.07)" }}>
          <span style={{ color: "#E5E7EB", fontSize: 12, fontWeight: 600, display: "block", marginBottom: 10 }}>Stop Distribution</span>
          <div style={{ display: "flex", height: 10, borderRadius: 5, overflow: "hidden", marginBottom: 8, gap: 2 }}>
            {stopDist.map((d: any, i: number) => (
              <div key={i} style={{ flex: d.stops || 1, background: d.col, borderRadius: i === 0 ? "5px 0 0 5px" : i === stopDist.length - 1 ? "0 5px 5px 0" : 0, boxShadow: `0 0 6px ${d.col}44` }} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {stopDist.map((d: any, i: number) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: d.col }} />
                <span style={{ color: "#9CA3AF", fontSize: 10.5 }}>{d.lbl} stops</span>
              </div>
            ))}
          </div>
        </div>

        {/* Route Comparison */}
        <div style={{ background: "#1A1D27", borderRadius: 10, padding: "12px 13px", border: "1px solid rgba(255,255,255,0.07)", marginBottom: 4 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{ color: "#E5E7EB", fontSize: 12, fontWeight: 600 }}>Route Comparison</span>
            <span style={{ background: "rgba(16,185,129,0.15)", color: "#10B981", fontSize: 10.5, fontWeight: 600, padding: "2px 7px", borderRadius: 8, border: "1px solid rgba(16,185,129,0.25)" }}>
              +{pctSaved}% saved
            </span>
          </div>
          {[
            { label: "Optimized",   value: totalDist, pct: optimizedPct,   color: "#00D4AA" },
            { label: "Unoptimized", value: unoptDist, pct: unoptimizedPct, color: "#374151" },
          ].map(row => (
            <div key={row.label} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                <span style={{ color: "#9CA3AF", fontSize: 11 }}>{row.label}</span>
                <span style={{ color: row.color, fontSize: 11, fontWeight: 600 }}>{row.value.toFixed(1)} km</span>
              </div>
              <div style={{ height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${animated ? row.pct : 0}%`, background: row.color, borderRadius: 3, transition: "width 1.2s ease", boxShadow: row.color !== "#374151" ? `0 0 8px ${row.color}66` : "none" }} />
              </div>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, padding: "7px 10px", background: "rgba(16,185,129,0.07)", borderRadius: 7, border: "1px solid rgba(16,185,129,0.15)" }}>
            <RefreshCw size={12} color="#10B981" strokeWidth={1.5} />
            <span style={{ color: "#10B981", fontSize: 11 }}>Saved {savedKm.toFixed(1)} km · ~{savedMin} minutes</span>
          </div>
        </div>
      </div>
    </div>
  );
}