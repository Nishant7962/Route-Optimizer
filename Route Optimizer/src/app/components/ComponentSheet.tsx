import React, { useState } from "react";
import {
  GripVertical, Trash2, MapPin, Plus, Truck, Zap, ArrowRight,
  TrendingDown, Hash, Clock, Play, Pause, SkipForward, SkipBack,
  ChevronDown, Loader2, CheckCircle2,
} from "lucide-react";

/* ── helpers ── */
const Card = ({ label, state, children }: { label: string; state?: string; children: React.ReactNode }) => (
  <div style={{ background: "#1A1D27", borderRadius: 12, padding: "16px 14px", border: "1px solid rgba(255,255,255,0.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)", display: "flex", flexDirection: "column", gap: 10 }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ color: "#6B7280", fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "1.2px" }}>{label}</span>
      {state && <span style={{ color: "#4B5563", fontSize: 9.5, background: "rgba(255,255,255,0.04)", borderRadius: 4, padding: "1px 6px" }}>{state}</span>}
    </div>
    {children}
  </div>
);

const SH = { fontFamily: "Inter, sans-serif" };

/* ── StopListItem ── */
function StopItem({ state }: { state: "default" | "hover" | "dragging" | "active" }) {
  const isActive   = state === "active";
  const isDragging = state === "dragging";
  const isHover    = state === "hover";
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 6, padding: "7px 8px 7px 4px",
      borderRadius: 7,
      background: isDragging ? "#252840" : isActive ? "rgba(0,212,170,0.07)" : isHover ? "rgba(255,255,255,0.03)" : "transparent",
      borderLeft: isActive ? "2.5px solid #00D4AA" : isDragging ? "2.5px solid rgba(255,255,255,0.18)" : "2.5px solid transparent",
      border: isActive ? "1px solid rgba(0,212,170,0.2)" : isDragging ? "1px solid rgba(255,255,255,0.10)" : "1px solid transparent",
      borderLeftWidth: 2.5,
      transform: isDragging ? "rotate(2deg) scale(1.03)" : "none",
      boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.5)" : "none",
      ...SH,
    }}>
      <GripVertical size={11} color={isDragging ? "#6B7280" : "#374151"} strokeWidth={1.5} style={{ flexShrink: 0 }} />
      <div style={{ width: 20, height: 20, borderRadius: "50%", background: isActive ? "#00D4AA" : "#F59E0B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: "#0F1117", flexShrink: 0 }}>03</div>
      <span style={{ flex: 1, color: isActive ? "#E5E7EB" : isDragging ? "#D1D5DB" : "#9CA3AF", fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Koramangala 5th Block</span>
      {isHover && <Trash2 size={12} color="#F87171" strokeWidth={1.5} style={{ flexShrink: 0 }} />}
      {isDragging && <span style={{ fontSize: 9, color: "#6B7280", background: "rgba(255,255,255,0.06)", borderRadius: 4, padding: "1px 5px", flexShrink: 0 }}>dragging</span>}
    </div>
  );
}

/* ── TruckCard ── */
function TruckCard({ state, color, label }: { state: "default" | "selected" | "empty"; color: string; label: string }) {
  const isSel = state === "selected";
  return (
    <div style={{
      background: "#222536", borderRadius: 8, padding: "10px 8px", textAlign: "center",
      border: isSel ? "1px solid rgba(0,212,170,0.4)" : "1px solid rgba(255,255,255,0.07)",
      boxShadow: isSel ? "0 0 0 1px rgba(0,212,170,0.12), inset 0 1px 0 rgba(255,255,255,0.04)" : "inset 0 1px 0 rgba(255,255,255,0.03)",
      minWidth: 72, ...SH,
    }}>
      {state === "empty"
        ? <div style={{ width: 28, height: 7, background: "rgba(255,255,255,0.08)", borderRadius: 4, margin: "0 auto 8px" }} />
        : <div style={{ width: 28, height: 7, background: color, borderRadius: 4, margin: "0 auto 8px", boxShadow: `0 0 8px ${color}66` }} />
      }
      <div style={{ color: state === "empty" ? "#4B5563" : "#9CA3AF", fontSize: 10.5, marginBottom: 5 }}>{label}</div>
      <div style={{ display: "inline-block", background: "rgba(255,255,255,0.07)", borderRadius: 8, padding: "1px 6px", color: state === "empty" ? "#374151" : "#6B7280", fontSize: 10 }}>
        {state === "empty" ? "—" : "4 stops"}
      </div>
    </div>
  );
}

/* ── OptimizeButton ── */
function OptimizeBtn({ state }: { state: "default" | "hover" | "loading" | "success" }) {
  return (
    <button style={{
      width: "100%", height: 44, borderRadius: 8, border: "none", cursor: "pointer",
      background: state === "success" ? "linear-gradient(135deg, #059669, #00D4AA)"
        : state === "hover" ? "linear-gradient(135deg, #00E6BC, #00CDE8)"
        : "linear-gradient(135deg, #00D4AA, #00B8D9)",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 14px", boxShadow: "0 4px 16px rgba(0,212,170,0.28)", ...SH,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
        {state === "loading"
          ? <div className="ro-spinner" style={{ width: 14, height: 14 }} />
          : state === "success"
          ? <CheckCircle2 size={14} color="#0F1117" fill="#0F1117" />
          : <Zap size={14} color="#0F1117" fill="#0F1117" />
        }
        <span style={{ color: "#0F1117", fontWeight: 700, fontSize: 13 }}>
          {state === "loading" ? "Optimizing..." : state === "success" ? "Routes Optimized!" : "Optimize Routes"}
        </span>
      </div>
      {state !== "loading" && <ArrowRight size={13} color="#0F1117" />}
    </button>
  );
}

/* ── StatCard ── */
function StatCard({ icon, label, value, sub, color, unit }: { icon: React.ReactNode; label: string; value: string; sub: React.ReactNode; color: string; unit?: string }) {
  return (
    <div style={{ background: "#222536", borderRadius: 10, padding: "11px 12px", border: "1px solid rgba(255,255,255,0.07)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)", minWidth: 120, ...SH }}>
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 7 }}>
        <div style={{ padding: 4, background: `${color}18`, borderRadius: 5, display: "flex" }}>{icon}</div>
        <span style={{ color: "#6B7280", fontSize: 10.5 }}>{label}</span>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 3, marginBottom: 5 }}>
        <span style={{ color, fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{value}</span>
        {unit && <span style={{ color: `${color}88`, fontSize: 11, fontWeight: 500 }}>{unit}</span>}
      </div>
      <div style={{ color: "#6B7280", fontSize: 10 }}>{sub}</div>
    </div>
  );
}

/* ── MapMarker ── */
function MapMarker({ variant, num, color }: { variant: "depot" | "stop" | "truck"; num?: string; color?: string }) {
  if (variant === "depot") {
    return (
      <div style={{ position: "relative", width: 36, height: 36 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1.5px solid #00D4AA", opacity: 0.5, animation: "pulseRing 1.8s ease-out infinite", transformOrigin: "center" }} />
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#1A2035", border: "2px solid #00D4AA", display: "flex", alignItems: "center", justifyContent: "center", position: "absolute", top: 4, left: 4, boxShadow: "0 0 10px rgba(0,212,170,0.35)" }}>
          <span style={{ color: "#00D4AA", fontSize: 13 }}>⌂</span>
        </div>
      </div>
    );
  }
  if (variant === "truck") {
    return (
      <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#1A2035", border: `2px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 8px ${color}55` }}>
        <svg width="16" height="11" viewBox="0 0 20 14" fill="none">
          <rect x="0" y="3" width="12" height="8" rx="1.5" fill={color} />
          <path d="M12 5h4l2 3v3h-6V5z" fill={color} />
          <circle cx="4"  cy="12" r="2" fill="#1A2035" stroke={color} strokeWidth="1.5" />
          <circle cx="14" cy="12" r="2" fill="#1A2035" stroke={color} strokeWidth="1.5" />
        </svg>
      </div>
    );
  }
  return (
    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#1A2035", border: `2px solid ${color}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 7px ${color}55` }}>
      <span style={{ color: "#FFF", fontSize: 10, fontWeight: 700, fontFamily: "Inter, sans-serif" }}>{num}</span>
    </div>
  );
}

/* ── RoutePolyline ── */
function PolylineDemo({ color, className, label }: { color: string; className: string; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <svg width="80" height="16" viewBox="0 0 80 16">
        <line x1="4" y1="8" x2="76" y2="8" stroke={color} strokeWidth="2.5"
          strokeLinecap="round" className={className} strokeDasharray="8 5" />
      </svg>
      <span style={{ color: "#9CA3AF", fontSize: 10.5, ...SH }}>{label}</span>
    </div>
  );
}

/* ── AddStopForm ── */
function AddStopFormDemo({ state }: { state: "empty" | "filled" | "error" }) {
  const isError = state === "error";
  const isFilled = state === "filled";
  return (
    <div style={{ background: isError ? "transparent" : "#222536", borderRadius: 9, padding: 10, border: isError ? "1px solid rgba(248,113,113,0.4)" : "1px solid rgba(255,255,255,0.07)", ...SH }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#1A1D27", borderRadius: 6, padding: "6px 8px", marginBottom: 6, border: `1px solid ${isError ? "rgba(248,113,113,0.3)" : "rgba(255,255,255,0.06)"}` }}>
        <MapPin size={12} color={isError ? "#F87171" : "#6B7280"} strokeWidth={1.5} />
        <span style={{ color: isFilled ? "#E5E7EB" : isError ? "#F87171" : "#4B5563", fontSize: 11 }}>
          {isFilled ? "21 MG Road, Bengaluru" : isError ? "Please enter an address" : "Enter address or click map..."}
        </span>
      </div>
      <div style={{ display: "flex", gap: 5, marginBottom: 7 }}>
        {["Lat", "Lng"].map(p => (
          <div key={p} style={{ flex: 1, background: "#1A1D27", borderRadius: 6, padding: "5px 7px", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span style={{ color: isFilled ? "#E5E7EB" : "#4B5563", fontSize: 10 }}>{isFilled ? (p === "Lat" ? "12.9716" : "77.5946") : p}</span>
          </div>
        ))}
      </div>
      <div style={{ height: 34, background: isError ? "rgba(248,113,113,0.15)" : "#00D4AA", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, border: isError ? "1px solid rgba(248,113,113,0.3)" : "none" }}>
        <Truck size={11} color={isError ? "#F87171" : "#0F1117"} />
        <Plus size={11} color={isError ? "#F87171" : "#0F1117"} />
        <span style={{ color: isError ? "#F87171" : "#0F1117", fontSize: 11.5, fontWeight: 700 }}>{isError ? "Fix errors first" : "Add Stop"}</span>
      </div>
    </div>
  );
}

/* ── AnimationControls ── */
function AnimControls({ state }: { state: "playing" | "paused" | "completed" }) {
  return (
    <div style={{ background: "#222536", borderRadius: 20, padding: "8px 14px", display: "flex", alignItems: "center", gap: 8, border: "1px solid rgba(255,255,255,0.08)", ...SH }}>
      <SkipBack size={12} color={state === "completed" ? "#374151" : "#9CA3AF"} />
      <div style={{ width: 26, height: 26, borderRadius: "50%", background: state === "completed" ? "#1A2035" : "#00D4AA", display: "flex", alignItems: "center", justifyContent: "center", border: state === "completed" ? "1px solid rgba(255,255,255,0.12)" : "none" }}>
        {state === "playing"
          ? <Pause size={11} color="#0F1117" fill="#0F1117" />
          : state === "paused"
          ? <Play size={11} color="#0F1117" fill="#0F1117" />
          : <Play size={11} color="#4B5563" fill="#4B5563" />
        }
      </div>
      <SkipForward size={12} color={state === "completed" ? "#374151" : "#9CA3AF"} />
      <div style={{ flex: 1, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ height: "100%", width: state === "playing" ? "48%" : state === "paused" ? "48%" : "100%", background: state === "completed" ? "#10B981" : "#00D4AA", borderRadius: 2 }} />
      </div>
      <span style={{ color: "#6B7280", fontSize: 10 }}>
        {state === "playing" ? "Playing" : state === "paused" ? "Paused" : "Done"}
      </span>
    </div>
  );
}

/* ── Badge/Chip ── */
function BadgeChip({ variant }: { variant: "live" | "optimizing" | "success" | "warning" | "stop-number" }) {
  const configs = {
    live:        { bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.25)", color: "#10B981", dot: "#10B981", label: "Live" },
    optimizing:  { bg: "rgba(0,212,170,0.12)",  border: "rgba(0,212,170,0.25)",  color: "#00D4AA", dot: "#00D4AA", label: "Optimizing" },
    success:     { bg: "rgba(16,185,129,0.12)", border: "rgba(16,185,129,0.25)", color: "#10B981", dot: null,      label: "✓ Optimized" },
    warning:     { bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.25)", color: "#F59E0B", dot: "#F59E0B", label: "High Load" },
    "stop-number": { bg: "#F59E0B", border: "none", color: "#0F1117", dot: null, label: "04" },
  };
  const c = configs[variant];
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 5, background: c.bg, borderRadius: variant === "stop-number" ? "50%" : 20, padding: variant === "stop-number" ? 0 : "3px 9px", border: `1px solid ${c.border}`, width: variant === "stop-number" ? 20 : "auto", height: variant === "stop-number" ? 20 : "auto", justifyContent: "center" }}>
      {c.dot && <div style={{ width: 5, height: 5, borderRadius: "50%", background: c.dot }} />}
      <span style={{ color: c.color, fontSize: variant === "stop-number" ? 9 : 11, fontWeight: variant === "stop-number" ? 700 : 600, ...SH }}>{c.label}</span>
    </div>
  );
}

/* ── SectionHeader ── */
function SectionHdr({ open = true }: { open?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: "#222536", borderRadius: 7, border: "1px solid rgba(255,255,255,0.06)", ...SH }}>
      <span style={{ color: "#00D4AA", fontSize: 10.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "1.5px" }}>Delivery Stops</span>
      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <span style={{ color: "#6B7280", fontSize: 11, background: "rgba(255,255,255,0.07)", borderRadius: 10, padding: "1px 7px" }}>12</span>
        <ChevronDown size={13} color="#6B7280" style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
      </div>
    </div>
  );
}

/* ── Main Component Sheet ── */
export function ComponentSheet() {
  return (
    <div className="ro-scroll" style={{ background: "#0F1117", minHeight: "100%", overflowY: "auto", padding: "28px 24px 48px", fontFamily: "Inter, sans-serif" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>

        {/* Title */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <div style={{ background: "#00D4AA", borderRadius: 7, padding: "5px 6px", display: "flex" }}>
              <span style={{ fontSize: 14 }}>🧩</span>
            </div>
            <h1 style={{ color: "#FFF", fontSize: 20, fontWeight: 700, margin: 0 }}>RouteOptimizer — Component Sheet</h1>
          </div>
          <p style={{ color: "#6B7280", fontSize: 12, margin: 0 }}>All UI components with states and variants · Dark theme <strong style={{ color: "#9CA3AF" }}>#0F1117</strong> · Teal <strong style={{ color: "#00D4AA" }}>#00D4AA</strong> accent · Inter font</p>
        </div>

        {/* Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>

          {/* 1. StopListItem */}
          <Card label="StopListItem" state="default">  <StopItem state="default" />  </Card>
          <Card label="StopListItem" state="hover">    <StopItem state="hover" />    </Card>
          <Card label="StopListItem" state="dragging">
            <StopItem state="dragging" />
            <p style={{ color: "#4B5563", fontSize: 9.5, margin: 0 }}>↑ Rotated 2° + elevated shadow</p>
          </Card>
          <Card label="StopListItem" state="active">   <StopItem state="active" />   </Card>

          {/* 2. TruckCard */}
          <Card label="TruckCard" state="default">
            <div style={{ display: "flex", gap: 6 }}>
              <TruckCard state="default"  color="#F59E0B" label="Truck 1" />
            </div>
          </Card>
          <Card label="TruckCard" state="selected">
            <TruckCard state="selected" color="#60A5FA" label="Truck 2" />
          </Card>
          <Card label="TruckCard" state="empty">
            <TruckCard state="empty" color="#374151" label="Truck 4" />
          </Card>
          {/* gap filler to maintain 4-col alignment */}
          <div />

          {/* 3. OptimizeButton */}
          <Card label="OptimizeButton" state="default">  <OptimizeBtn state="default" />  </Card>
          <Card label="OptimizeButton" state="hover">    <OptimizeBtn state="hover" />    </Card>
          <Card label="OptimizeButton" state="loading">  <OptimizeBtn state="loading" />  </Card>
          <Card label="OptimizeButton" state="success">  <OptimizeBtn state="success" />  </Card>

          {/* 4. StatCard */}
          <Card label="StatCard" state="distance">
            <StatCard icon={<TrendingDown size={12} color="#00D4AA" strokeWidth={1.5} />}
              label="Distance" value="142.3" unit="km" sub={<span style={{ color: "#10B981" }}>↓ 23% saved</span>} color="#00D4AA" />
          </Card>
          <Card label="StatCard" state="stops">
            <StatCard icon={<Hash size={12} color="#F59E0B" strokeWidth={1.5} />}
              label="Stops" value="12" sub="Across 3 trucks" color="#F59E0B" />
          </Card>
          <Card label="StatCard" state="time">
            <StatCard icon={<Clock size={12} color="#E5E7EB" strokeWidth={1.5} />}
              label="Est. Time" value="4h 32m" sub="Avg 1h 31m/truck" color="#E5E7EB" />
          </Card>
          <Card label="StatCard" state="efficiency">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="54" height="54" viewBox="0 0 54 54" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="27" cy="27" r="22" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="4" />
                  <circle cx="27" cy="27" r="22" fill="none" stroke="#00D4AA" strokeWidth="4"
                    strokeDasharray={138} strokeDashoffset={138 * 0.13} strokeLinecap="round"
                    style={{ filter: "drop-shadow(0 0 4px rgba(0,212,170,0.5))" }} />
                </svg>
                <span style={{ position: "absolute", color: "#00D4AA", fontSize: 12, fontWeight: 700 }}>87%</span>
              </div>
              <div>
                <div style={{ color: "#6B7280", fontSize: 10.5 }}>Efficiency</div>
                <div style={{ color: "#E5E7EB", fontSize: 11, marginTop: 4 }}>+12% vs last</div>
              </div>
            </div>
          </Card>

          {/* 5. MapMarker */}
          <Card label="MapMarker" state="depot">
            <div style={{ display: "flex", justifyContent: "center" }}><MapMarker variant="depot" /></div>
          </Card>
          {[1,2,3,4,5].map(n => (
            <Card key={n} label="MapMarker" state={`stop-${n}`}>
              <div style={{ display: "flex", justifyContent: "center" }}>
                <MapMarker variant="stop" num={String(n).padStart(2,"0")} color={["#F59E0B","#F59E0B","#60A5FA","#60A5FA","#F87171"][n-1]} />
              </div>
            </Card>
          ))}
          {[["#F59E0B","amber"],["#60A5FA","blue"],["#F87171","coral"]].map(([col,lbl]) => (
            <Card key={lbl} label="MapMarker" state={`truck-${lbl}`}>
              <div style={{ display: "flex", justifyContent: "center" }}><MapMarker variant="truck" color={col} /></div>
            </Card>
          ))}

          {/* 6. RoutePolyline */}
          <Card label="RoutePolyline" state="truck1/amber">
            <PolylineDemo color="#F59E0B" className="dash-animate-amber" label="Truck 1 — Animated" />
          </Card>
          <Card label="RoutePolyline" state="truck2/blue">
            <PolylineDemo color="#60A5FA" className="dash-animate-blue" label="Truck 2 — Animated" />
          </Card>
          <Card label="RoutePolyline" state="truck3/coral">
            <PolylineDemo color="#F87171" className="dash-animate-coral" label="Truck 3 — Animated" />
          </Card>
          <Card label="RoutePolyline" state="unoptimized/gray">
            <PolylineDemo color="#4B5563" className="" label="Unoptimized — Static" />
          </Card>

          {/* 7. AddStopForm */}
          <Card label="AddStopForm" state="empty">   <AddStopFormDemo state="empty" />   </Card>
          <Card label="AddStopForm" state="filled">  <AddStopFormDemo state="filled" />  </Card>
          <Card label="AddStopForm" state="error">   <AddStopFormDemo state="error" />   </Card>
          <div />

          {/* 8. AnimationControls */}
          <Card label="AnimControls" state="playing">   <AnimControls state="playing" />   </Card>
          <Card label="AnimControls" state="paused">    <AnimControls state="paused" />    </Card>
          <Card label="AnimControls" state="completed"> <AnimControls state="completed" /> </Card>
          <div />

          {/* 9. Badge/Chip */}
          <Card label="Badge" state="live">         <BadgeChip variant="live" />         </Card>
          <Card label="Badge" state="optimizing">   <BadgeChip variant="optimizing" />   </Card>
          <Card label="Badge" state="success">      <BadgeChip variant="success" />      </Card>
          <Card label="Badge" state="warning">      <BadgeChip variant="warning" />      </Card>
          <Card label="Badge" state="stop-numbers">
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {[1,2,3,4,5].map(n => (
                <div key={n} style={{ width: 20, height: 20, borderRadius: "50%", background: ["#F59E0B","#F59E0B","#60A5FA","#60A5FA","#F87171"][n-1], display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: "#0F1117", fontFamily: "Inter, sans-serif" }}>
                  {String(n).padStart(2,"0")}
                </div>
              ))}
            </div>
          </Card>
          <div /><div /><div />

          {/* 10. SectionHeader */}
          <Card label="SectionHeader" state="expanded" >  <SectionHdr open={true}  /> </Card>
          <Card label="SectionHeader" state="collapsed">  <SectionHdr open={false} /> </Card>
          <div /><div />

        </div>

        {/* Footer legend */}
        <div style={{ marginTop: 32, padding: "16px 18px", background: "#1A1D27", borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ color: "#6B7280", fontSize: 10.5, margin: 0 }}>
            <strong style={{ color: "#9CA3AF" }}>Component naming:</strong>&nbsp;
            PascalCase components · States shown as lowercase label badges ·
            All components use <span style={{ color: "#00D4AA" }}>Inter</span> font ·
            Icons from <span style={{ color: "#9CA3AF" }}>lucide-react</span> (16px, strokeWidth 1.5) ·
            Teal <span style={{ color: "#00D4AA" }}>#00D4AA</span> · Amber <span style={{ color: "#F59E0B" }}>#F59E0B</span> · Coral <span style={{ color: "#F87171" }}>#F87171</span> · Blue <span style={{ color: "#60A5FA" }}>#60A5FA</span>
          </p>
        </div>

      </div>
    </div>
  );
}
