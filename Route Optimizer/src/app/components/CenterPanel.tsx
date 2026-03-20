import React, { useState, useEffect } from "react";
import {
  ZoomIn, ZoomOut, FileText, Share2, Play, Pause, SkipForward,
  ChevronRight, Loader2, Navigation, SkipBack,
} from "lucide-react";

const DEPOT = { x: 430, y: 310 };

const STOPS = [
  { id: 1,  x: 185, y: 155, label: "21 MG Road",          truck: 1, num: "01" },
  { id: 2,  x: 310, y:  75, label: "Indiranagar",          truck: 1, num: "02" },
  { id: 3,  x:  95, y: 272, label: "Koramangala",          truck: 1, num: "03" },
  { id: 4,  x: 155, y: 442, label: "HSR Layout",           truck: 1, num: "04" },
  { id: 5,  x: 560, y:  88, label: "Whitefield",           truck: 2, num: "05" },
  { id: 6,  x: 725, y: 168, label: "Electronic City",      truck: 2, num: "06" },
  { id: 7,  x: 790, y: 318, label: "Sarjapur Road",        truck: 2, num: "07" },
  { id: 8,  x: 648, y: 472, label: "Bellandur",            truck: 2, num: "08" },
  { id: 9,  x: 492, y: 490, label: "Jayanagar",            truck: 3, num: "09" },
  { id: 10, x: 326, y: 555, label: "JP Nagar",             truck: 3, num: "10" },
  { id: 11, x: 156, y: 515, label: "Banashankari",         truck: 3, num: "11" },
  { id: 12, x:  82, y: 392, label: "Kanakapura Rd",        truck: 3, num: "12" },
];

const TRUCK_COLORS = { 1: "#F59E0B", 2: "#60A5FA", 3: "#F87171" } as Record<number, string>;
const TRUCK_NAMES  = { 1: "T1", 2: "T2", 3: "T3" } as Record<number, string>;

const ROUTES = {
  1: `${DEPOT.x},${DEPOT.y} 185,155 310,75 95,272 155,442 ${DEPOT.x},${DEPOT.y}`,
  2: `${DEPOT.x},${DEPOT.y} 560,88 725,168 790,318 648,472 ${DEPOT.x},${DEPOT.y}`,
  3: `${DEPOT.x},${DEPOT.y} 492,490 326,555 156,515 82,392 ${DEPOT.x},${DEPOT.y}`,
};

const TRUCK_POS = [
  { id: 1, x: 248, y: 115, color: "#F59E0B", cls: "dash-animate-amber" },
  { id: 2, x: 642, y: 128, color: "#60A5FA", cls: "dash-animate-blue"  },
  { id: 3, x: 409, y: 522, color: "#F87171", cls: "dash-animate-coral" },
];

const DASH_CLS = ["dash-animate-amber", "dash-animate-blue", "dash-animate-coral"];

const STEPS = [
  "Truck 1 → Stop 02: Indiranagar 100 Feet Rd",
  "Truck 2 → Stop 06: Electronic City Phase 1",
  "Truck 3 → Stop 10: JP Nagar 7th Phase",
  "Truck 1 → Stop 03: Koramangala 5th Block",
  "Truck 2 → Stop 07: Sarjapur Road, Arekere",
  "Truck 3 → Stop 11: Banashankari 2nd Stage",
];

// City block rectangles for the map background
const BLOCKS = [
  [68,55,74,55],[148,55,72,55],[228,55,72,35],[308,55,62,55],[378,55,52,35],
  [440,55,72,55],[520,55,72,35],[600,55,72,55],[680,55,72,35],[760,55,72,55],
  [68,118,74,55],[148,118,72,55],[228,118,72,55],[468,118,72,55],
  [548,118,72,55],[628,118,72,55],[708,118,72,55],[768,118,72,55],
  [68,182,74,55],[308,182,62,55],[378,182,52,55],[440,182,72,55],
  [548,182,72,55],[628,182,72,35],[708,182,72,55],[768,182,72,55],
  [68,245,74,55],[148,245,72,55],[308,245,62,55],[628,245,72,55],
  [708,245,72,55],[768,245,72,55],
  [68,308,74,55],[148,308,72,55],[228,308,72,55],[548,308,72,55],
  [628,308,72,55],[708,308,72,55],[768,308,72,55],
  [68,372,74,55],[148,372,72,55],[228,372,72,55],[308,372,62,55],
  [648,372,72,55],[708,372,72,55],[768,372,72,55],
  [68,435,74,55],[228,435,72,55],[308,435,62,55],[378,435,52,55],
  [548,435,72,55],[628,435,72,55],[708,435,72,55],[768,435,72,55],
  [68,500,74,55],[148,500,72,55],[228,500,72,55],[628,500,72,55],[708,500,55,55],
  [68,562,74,55],[148,562,72,35],[228,562,72,35],[308,562,52,35],[378,562,52,35],
  [508,562,52,35],[578,562,52,35],[648,562,52,35],[718,562,52,35],[768,562,55,35],
];

// Inline truck SVG icon
function TruckIcon({ color }: { color: string }) {
  return (
    <svg width="18" height="13" viewBox="0 0 20 14" fill="none">
      <rect x="0" y="3" width="12" height="8" rx="1.5" fill={color} />
      <path d="M12 5h4l2 3v3h-6V5z" fill={color} />
      <circle cx="4"  cy="12" r="2" fill="#0F1117" stroke={color} strokeWidth="1.5" />
      <circle cx="14" cy="12" r="2" fill="#0F1117" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

interface CenterPanelProps { isOptimizing: boolean; }

// Map zoom levels: viewBox shrinks/grows
const ZOOM_LEVELS = [
  "0 0 860 640",
  "86 64 688 512",
  "172 128 516 384",
];

export function CenterPanel({ isOptimizing }: CenterPanelProps) {
  const [playState, setPlay]    = useState<"playing" | "paused" | "completed">("playing");
  const [progress, setProgress] = useState(0.42);
  const [stepIdx, setStepIdx]   = useState(1);
  const [selectedStop, setSel]  = useState<number | null>(null);
  const [zoomIdx, setZoomIdx]   = useState(0);

  useEffect(() => {
    if (playState !== "playing") return;
    const id = setInterval(() => {
      setProgress(p => {
        if (p >= 1) { setPlay("completed"); return 1; }
        return p + 0.002;
      });
      setStepIdx(i => (i + 1) % STEPS.length);
    }, 800);
    return () => clearInterval(id);
  }, [playState]);

  const togglePlay = () => {
    if (playState === "completed") { setProgress(0); setPlay("playing"); }
    else setPlay(p => p === "playing" ? "paused" : "playing");
  };

  const zoomIn  = () => setZoomIdx(z => Math.min(z + 1, ZOOM_LEVELS.length - 1));
  const zoomOut = () => setZoomIdx(z => Math.max(z - 1, 0));

  return (
    <div style={{ flex: 1, position: "relative", background: "#0F1520", overflow: "hidden", display: "flex", flexDirection: "column" }}>

      {/* ── Top overlay bar ── */}
      <div style={{
        position: "absolute", top: 12, left: 16, right: 16, zIndex: 20,
        background: "rgba(15,17,35,0.88)", backdropFilter: "blur(12px)",
        borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)",
        display: "flex", alignItems: "center", padding: "8px 14px", gap: 12,
        boxShadow: "0 4px 24px rgba(0,0,0,0.5)",
      }}>
        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#6B7280", fontSize: 12 }}>
          <span>Dashboard</span>
          <ChevronRight size={12} color="#4B5563" />
          <span style={{ color: "#E5E7EB" }}>Route Planner</span>
        </div>

        <div style={{ flex: 1 }} />

        {/* Status chip */}
        <div style={{ display: "flex", alignItems: "center", gap: 7, background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "4px 11px", border: "1px solid rgba(255,255,255,0.08)" }}>
          {isOptimizing
            ? <Loader2 size={12} color="#00D4AA" style={{ animation: "spinnerSpin 0.8s linear infinite" }} />
            : <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981", boxShadow: "0 0 6px #10B981" }} />
          }
          <span style={{ color: "#D1D5DB", fontSize: 12, fontWeight: 500 }}>
            12 stops · 3 trucks · {isOptimizing ? "Optimizing..." : "Optimized"}
          </span>
        </div>

        <div style={{ flex: 1 }} />

        {/* Right actions */}
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 11px", background: "transparent", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 7, cursor: "pointer", color: "#9CA3AF", fontSize: 12, transition: "border-color 0.15s" }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.25)")}
            onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)")}
          >
            <FileText size={13} strokeWidth={1.5} /> Export PDF
          </button>
          <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 11px", background: "#00D4AA", border: "none", borderRadius: 7, cursor: "pointer", color: "#0F1117", fontSize: 12, fontWeight: 600, transition: "filter 0.15s" }}
            onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.1)")}
            onMouseLeave={e => (e.currentTarget.style.filter = "brightness(1)")}
          >
            <Share2 size={13} strokeWidth={2} /> Share Route
          </button>
        </div>
      </div>

      {/* ── Map SVG ── */}
      <div style={{ flex: 1, position: "relative" }}>
        <svg
          width="100%" height="100%"
          viewBox={ZOOM_LEVELS[zoomIdx]}
          preserveAspectRatio="xMidYMid slice"
          style={{ display: "block", transition: "viewBox 0.3s" }}
        >
          <defs>
            <radialGradient id="depotGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#00D4AA" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#00D4AA" stopOpacity="0" />
            </radialGradient>
            <filter id="markerGlow">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="selectedGlow">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* ── Water / base ── */}
          <rect width="860" height="640" fill="#0F1520" />

          {/* Water river shapes */}
          <path d="M0,580 Q60,560 80,600 Q120,640 0,640Z" fill="#0A111C" opacity="0.9" />
          <path d="M760,0 Q800,60 860,40 L860,0Z" fill="#0A111C" opacity="0.7" />

          {/* Land mass */}
          <rect x="0" y="0" width="860" height="640" fill="#1A2035" />
          {/* Subtle districts */}
          <rect x="60" y="55" width="740" height="520" rx="4" fill="#1E2640" opacity="0.5" />

          {/* City blocks */}
          {BLOCKS.map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill="#222D48" opacity="0.6" />
          ))}

          {/* ── Road grid — minor ── */}
          {[60,120,180,240,300,360,420,480,540,600,660,720,780].map(x => (
            <line key={`v${x}`} x1={x} y1={0} x2={x} y2={640} stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
          ))}
          {[55,118,182,245,308,372,435,500,562,620].map(y => (
            <line key={`h${y}`} x1={0} y1={y} x2={860} y2={y} stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
          ))}
          {/* Major roads */}
          {[120,300,480,660].map(x => (
            <line key={`mv${x}`} x1={x} y1={0} x2={x} y2={640} stroke="rgba(255,255,255,0.07)" strokeWidth="2.5" />
          ))}
          {[118,245,372,500].map(y => (
            <line key={`mh${y}`} x1={0} y1={y} x2={860} y2={y} stroke="rgba(255,255,255,0.07)" strokeWidth="2.5" />
          ))}
          {/* Diagonal roads */}
          <line x1="60" y1="640" x2="300" y2="308" stroke="rgba(255,255,255,0.055)" strokeWidth="2" />
          <line x1="560" y1="0" x2="860" y2="245" stroke="rgba(255,255,255,0.045)" strokeWidth="1.5" />

          {/* ── Route polylines ── */}
          {/* Unoptimized ghost routes (gray, behind) */}
          <polyline points={`${DEPOT.x},${DEPOT.y} 155,442 310,75 95,272 185,155 ${DEPOT.x},${DEPOT.y}`}
            fill="none" stroke="rgba(107,114,128,0.25)" strokeWidth="1.5" strokeDasharray="4 8" />
          {/* Optimized routes */}
          {([1, 2, 3] as const).map((tid) => (
            <polyline key={tid} points={ROUTES[tid]}
              fill="none" stroke={TRUCK_COLORS[tid]} strokeWidth="2.5" strokeLinecap="round"
              className={DASH_CLS[tid - 1]} opacity="0.85"
            />
          ))}
          {/* Route glow */}
          {([1, 2, 3] as const).map((tid) => (
            <polyline key={`gl${tid}`} points={ROUTES[tid]}
              fill="none" stroke={TRUCK_COLORS[tid]} strokeWidth="6" opacity="0.12"
              strokeLinecap="round"
            />
          ))}

          {/* ── Depot marker ── */}
          <circle cx={DEPOT.x} cy={DEPOT.y} r="26" fill="url(#depotGlow)" />
          <circle className="depot-pulse" cx={DEPOT.x} cy={DEPOT.y} r="10" fill="none" stroke="#00D4AA" strokeWidth="1.5" opacity="0.7" />
          <circle cx={DEPOT.x} cy={DEPOT.y} r="14" fill="#1A2035" stroke="#00D4AA" strokeWidth="2" />
          <text x={DEPOT.x} y={DEPOT.y + 5} textAnchor="middle" fill="#00D4AA" fontSize="12" fontWeight="700">⌂</text>

          {/* ── Stop markers ── */}
          {STOPS.map(stop => {
            const col = TRUCK_COLORS[stop.truck];
            const isSel = selectedStop === stop.id;
            return (
              <g key={stop.id} style={{ cursor: "pointer" }} onClick={() => setSel(isSel ? null : stop.id)}>
                {isSel && (
                  <circle cx={stop.x} cy={stop.y} r="16" fill="none" stroke="white" strokeWidth="2" opacity="0.6"
                    filter="url(#selectedGlow)" />
                )}
                <circle cx={stop.x} cy={stop.y} r={isSel ? 12 : 10} fill="#1A2035" stroke={col} strokeWidth="2"
                  filter="url(#markerGlow)" />
                <text x={stop.x} y={stop.y + 4} textAnchor="middle" fill="white" fontSize="9" fontWeight="700"
                  fontFamily="Inter, sans-serif">
                  {stop.num}
                </text>
                {isSel && (
                  <>
                    <rect x={stop.x - 38} y={stop.y + 16} width="76" height="18" rx="4" fill="#1A1D27" stroke={col} strokeWidth="1" opacity="0.92" />
                    <text x={stop.x} y={stop.y + 28} textAnchor="middle" fill="white" fontSize="9" fontWeight="600"
                      fontFamily="Inter, sans-serif" style={{ pointerEvents: "none" }}>
                      {stop.label}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* ── Truck position markers with real SVG icon ── */}
          {TRUCK_POS.map(tp => (
            <g key={tp.id} className="truck-float" style={{ transformOrigin: `${tp.x}px ${tp.y}px` }}>
              <circle cx={tp.x} cy={tp.y} r="16" fill="#1A1D27" stroke={tp.color} strokeWidth="1.5"
                filter="url(#markerGlow)" />
              {/* Embed inline truck path centered on tp.x, tp.y */}
              <g transform={`translate(${tp.x - 9}, ${tp.y - 6})`}>
                <rect x="0" y="3" width="12" height="8" rx="1.5" fill={tp.color} />
                <path d="M12 5h4l2 3v3h-6V5z" fill={tp.color} />
                <circle cx="4"  cy="12" r="1.8" fill="#1A1D27" stroke={tp.color} strokeWidth="1.2" />
                <circle cx="14" cy="12" r="1.8" fill="#1A1D27" stroke={tp.color} strokeWidth="1.2" />
              </g>
              {/* Truck label badge */}
              <text x={tp.x} y={tp.y + 25} textAnchor="middle" fill={tp.color} fontSize="8" fontWeight="700" fontFamily="Inter, sans-serif">
                {TRUCK_NAMES[tp.id]}
              </text>
            </g>
          ))}

          {/* ── Zoom controls (interactive, top-right) ── */}
          <g style={{ cursor: "pointer" }} onClick={zoomIn}>
            <rect x="808" y="64" width="36" height="34" rx="8" fill="#1A1D27" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            <text x="826" y="87" textAnchor="middle" fill={zoomIdx < ZOOM_LEVELS.length - 1 ? "#9CA3AF" : "#374151"} fontSize="18" fontWeight="300" style={{ userSelect: "none" }}>+</text>
          </g>
          <line x1="808" y1="99" x2="844" y2="99" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
          <g style={{ cursor: "pointer" }} onClick={zoomOut}>
            <rect x="808" y="99" width="36" height="34" rx="0" fill="#1A1D27" stroke="rgba(255,255,255,0.10)" strokeWidth="0" />
            <rect x="808" y="99" width="36" height="35" rx="8" fill="#1A1D27" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            <text x="826" y="122" textAnchor="middle" fill={zoomIdx > 0 ? "#9CA3AF" : "#374151"} fontSize="18" fontWeight="300" style={{ userSelect: "none" }}>−</text>
          </g>

          {/* ── Compass rose (top-right corner) ── */}
          <g transform="translate(800, 20)">
            <circle cx="12" cy="12" r="11" fill="#1A1D27" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            <text x="12" y="9" textAnchor="middle" fill="#00D4AA" fontSize="7" fontWeight="700" fontFamily="Inter, sans-serif">N</text>
            <polygon points="12,10 10,16 12,14 14,16" fill="#00D4AA" opacity="0.9" />
            <polygon points="12,10 10,16 12,14 14,16" fill="#00D4AA" opacity="0.9" transform="rotate(180, 12, 13)" />
          </g>

          {/* ── Map legend (bottom-left floating) ── */}
          <g transform="translate(14, 490)">
            <rect x="0" y="0" width="118" height="82" rx="8" fill="rgba(15,17,35,0.88)"
              stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <text x="10" y="16" fill="#6B7280" fontSize="8" fontWeight="600" fontFamily="Inter, sans-serif"
              style={{ textTransform: "uppercase", letterSpacing: "1px" }}>ROUTE LEGEND</text>
            {/* Depot */}
            <circle cx="18" cy="28" r="5" fill="#1A2035" stroke="#00D4AA" strokeWidth="1.5" />
            <text x="18" y="32" textAnchor="middle" fill="#00D4AA" fontSize="6" fontWeight="700">⌂</text>
            <text x="29" y="32" fill="#9CA3AF" fontSize="8.5" fontFamily="Inter, sans-serif">Depot / Warehouse</text>
            {/* T1 */}
            <line x1="10" y1="44" x2="26" y2="44" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 3" />
            <text x="29" y="48" fill="#9CA3AF" fontSize="8.5" fontFamily="Inter, sans-serif">Truck 1 (Amber)</text>
            {/* T2 */}
            <line x1="10" y1="58" x2="26" y2="58" stroke="#60A5FA" strokeWidth="2" strokeDasharray="4 3" />
            <text x="29" y="62" fill="#9CA3AF" fontSize="8.5" fontFamily="Inter, sans-serif">Truck 2 (Blue)</text>
            {/* T3 */}
            <line x1="10" y1="72" x2="26" y2="72" stroke="#F87171" strokeWidth="2" strokeDasharray="4 3" />
            <text x="29" y="76" fill="#9CA3AF" fontSize="8.5" fontFamily="Inter, sans-serif">Truck 3 (Coral)</text>
          </g>
        </svg>
      </div>

      {/* ── Bottom animation controls ── */}
      <div style={{
        position: "absolute", bottom: 16, left: 16, right: 16, zIndex: 20,
        background: "rgba(15,17,35,0.90)", backdropFilter: "blur(14px)",
        borderRadius: 12, border: "1px solid rgba(255,255,255,0.08)",
        padding: "12px 16px", boxShadow: "0 -4px 24px rgba(0,0,0,0.5)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Truck route timeline */}
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 0, overflowX: "hidden" }}>
            {/* T1 */}
            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
              <div style={{ width: 20, height: 14, borderRadius: 3, background: "#F59E0B22", border: "1px solid #F59E0B66", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: 8, color: "#F59E0B" }}>T1</span>
              </div>
            </div>
            {[1,2,3,4].map(n => (
              <React.Fragment key={n}>
                <div style={{ flex: 1, height: 1.5, background: progress > (n - 1) * 0.083 ? "#F59E0B" : "rgba(255,255,255,0.08)" }} />
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: progress > n * 0.083 ? "#F59E0B" : "rgba(255,255,255,0.15)", flexShrink: 0 }} />
              </React.Fragment>
            ))}
            {/* T2 */}
            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0, margin: "0 4px" }}>
              <div style={{ width: 20, height: 14, borderRadius: 3, background: "#60A5FA22", border: "1px solid #60A5FA66", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: 8, color: "#60A5FA" }}>T2</span>
              </div>
            </div>
            {[5,6,7,8].map(n => (
              <React.Fragment key={n}>
                <div style={{ flex: 1, height: 1.5, background: progress > (n - 1) * 0.083 ? "#60A5FA" : "rgba(255,255,255,0.08)" }} />
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: progress > n * 0.083 ? "#60A5FA" : "rgba(255,255,255,0.15)", flexShrink: 0 }} />
              </React.Fragment>
            ))}
            {/* T3 */}
            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0, margin: "0 4px" }}>
              <div style={{ width: 20, height: 14, borderRadius: 3, background: "#F8717122", border: "1px solid #F8717166", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: 8, color: "#F87171" }}>T3</span>
              </div>
            </div>
            {[9,10,11,12].map(n => (
              <React.Fragment key={n}>
                <div style={{ flex: 1, height: 1.5, background: progress > (n - 1) * 0.083 ? "#F87171" : "rgba(255,255,255,0.08)" }} />
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: progress > n * 0.083 ? "#F87171" : "rgba(255,255,255,0.15)", flexShrink: 0 }} />
              </React.Fragment>
            ))}
          </div>

          {/* Step label */}
          <div style={{ flexShrink: 0, maxWidth: 200 }}>
            <p style={{ color: "#9CA3AF", fontSize: 10, marginBottom: 2 }}>Current step</p>
            <p style={{ color: "#E5E7EB", fontSize: 11, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{STEPS[stepIdx]}</p>
          </div>

          {/* Play controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.06)", borderRadius: 20, padding: "6px 10px", border: "1px solid rgba(255,255,255,0.08)", flexShrink: 0 }}>
            <button onClick={() => setStepIdx(i => (i - 1 + STEPS.length) % STEPS.length)} style={{ width: 24, height: 24, borderRadius: "50%", background: "rgba(255,255,255,0.07)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <SkipBack size={11} color="#9CA3AF" />
            </button>
            <button onClick={togglePlay} style={{ width: 28, height: 28, borderRadius: "50%", background: "#00D4AA", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {playState === "playing"
                ? <Pause size={12} color="#0F1117" fill="#0F1117" />
                : <Play size={12} color="#0F1117" fill="#0F1117" />
              }
            </button>
            <button onClick={() => setStepIdx(i => (i + 1) % STEPS.length)} style={{ width: 24, height: 24, borderRadius: "50%", background: "rgba(255,255,255,0.07)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <SkipForward size={11} color="#9CA3AF" />
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ marginTop: 10, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress * 100}%`, background: "linear-gradient(90deg, #00D4AA, #60A5FA)", borderRadius: 2, transition: "width 0.8s ease" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ color: "#4B5563", fontSize: 10 }}>0%</span>
          <span style={{ color: "#6B7280", fontSize: 10 }}>{Math.round(progress * 100)}% complete</span>
          <span style={{ color: "#4B5563", fontSize: 10 }}>100%</span>
        </div>
      </div>
    </div>
  );
}
