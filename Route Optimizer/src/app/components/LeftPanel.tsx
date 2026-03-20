import React, { useState, useEffect } from "react";
import {
  Truck, MapPin, Plus, GripVertical, Trash2, ChevronDown,
  Minus, Zap, ArrowRight, Loader2, CheckCircle2, Database,
} from "lucide-react";
import { addStop, deleteStop, reorderStops, geocodeAddress } from "../../lib/api";

const TRUCK_META: Record<number, { color: string; label: string }> = {
  1: { color: "#F59E0B", label: "Truck 1" },
  2: { color: "#60A5FA", label: "Truck 2" },
  3: { color: "#F87171", label: "Truck 3" },
  4: { color: "#A78BFA", label: "Truck 4" },
  5: { color: "#34D399", label: "Truck 5" },
  6: { color: "#F472B6", label: "Truck 6" },
};

// Fallback mock data used when API is offline
const DEMO_STOPS = [
  { id: "1", address: "21 MG Road, Bengaluru",        truckId: 1, sequenceOrder: 1 },
  { id: "2", address: "Indiranagar 100 Feet Rd",       truckId: 1, sequenceOrder: 2 },
  { id: "3", address: "Koramangala 5th Block",         truckId: 1, sequenceOrder: 3 },
  { id: "4", address: "HSR Layout Sector 1",           truckId: 1, sequenceOrder: 4 },
  { id: "5", address: "Whitefield Main Road",          truckId: 2, sequenceOrder: 5 },
  { id: "6", address: "Electronic City Phase 1",       truckId: 2, sequenceOrder: 6 },
  { id: "7", address: "Sarjapur Road, Arekere",        truckId: 2, sequenceOrder: 7 },
  { id: "8", address: "Bellandur Outer Ring Rd",       truckId: 2, sequenceOrder: 8 },
  { id: "9", address: "Jayanagar 4th Block",           truckId: 3, sequenceOrder: 9 },
  { id: "10", address: "JP Nagar 7th Phase",           truckId: 3, sequenceOrder: 10 },
  { id: "11", address: "Banashankari 2nd Stage",       truckId: 3, sequenceOrder: 11 },
  { id: "12", address: "Kanakapura Rd, Gottigere",     truckId: 3, sequenceOrder: 12 },
];

const S: React.CSSProperties = { fontFamily: "Inter, sans-serif" };

interface LeftPanelProps {
  optimizeState: "default" | "loading" | "success";
  onOptimize: () => void;
  stops?: any[];
  trucks?: any[];
  sessionId?: string | null;
  onStopsChange?: () => void;
  onTruckCountChange?: (count: number) => void;
}

export function LeftPanel({
  optimizeState, onOptimize,
  stops: apiStops, trucks: apiTrucks, sessionId,
  onStopsChange, onTruckCountChange,
}: LeftPanelProps) {
  const isLive = !!apiStops;
  const stops   = apiStops   ?? DEMO_STOPS;
  const truckCount = apiTrucks ? apiTrucks.length : 3;

  const [activeStop, setActiveStop]   = useState<string | number>(3);
  const [draggingStop, setDragging]   = useState<string | number | null>(3);
  const [hoveredStop, setHovered]     = useState<string | number | null>(null);
  const [selectedTruck, setTruck]     = useState(1);
  const [stopsOpen, setStopsOpen]     = useState(true);
  const [fleetOpen, setFleetOpen]     = useState(true);
  const [addr, setAddr]               = useState("");
  const [lat, setLat]                 = useState("");
  const [lng, setLng]                 = useState("");
  const [formError, setFormError]     = useState(false);
  const [addingStop, setAddingStop]   = useState(false);
  const [geocoding, setGeocoding]     = useState(false);
  const [deletingId, setDeletingId]   = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDragging(null), 3000);
    return () => clearTimeout(id);
  }, []);

  const stopsByTruck = (t: number) => stops.filter((s: any) => s.truckId === t || s.truck === t).length;
  const border = (color: string) => `1px solid ${color}`;

  // Geocode on address blur
  const handleAddrBlur = async () => {
    if (!addr.trim() || lat || lng) return;
    setGeocoding(true);
    try {
      const geo = await geocodeAddress(addr);
      setLat(String(geo.lat));
      setLng(String(geo.lng));
    } catch {/* noop */}
    finally { setGeocoding(false); }
  };

  const handleAddStop = async () => {
    if (!addr.trim()) { setFormError(true); setTimeout(() => setFormError(false), 2000); return; }
    if (isLive && sessionId) {
      setAddingStop(true);
      try {
        await addStop(sessionId, {
          address: addr.trim(),
          lat: lat ? parseFloat(lat) : undefined,
          lng: lng ? parseFloat(lng) : undefined,
          truckId: selectedTruck,
        });
        await onStopsChange?.();
        setAddr(""); setLat(""); setLng(""); setFormError(false);
      } catch { setFormError(true); setTimeout(() => setFormError(false), 2000); }
      finally { setAddingStop(false); }
    }
  };

  const handleDeleteStop = async (stopId: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isLive || !sessionId) return;
    setDeletingId(String(stopId));
    try {
      await deleteStop(sessionId, String(stopId));
      await onStopsChange?.();
    } catch { /* noop */ }
    finally { setDeletingId(null); }
  };

  const numInputStyle: React.CSSProperties = {
    appearance: "textfield", WebkitAppearance: "none", MozAppearance: "textfield",
    background: "#222536", border: "1px solid rgba(255,255,255,0.07)", color: "#9CA3AF",
    borderRadius: 6, padding: "5px 7px", fontSize: 11, width: "100%", ...S,
  };

  return (
    <div style={{ width: 320, minWidth: 320, background: "#0F1117", borderRight: border("rgba(255,255,255,0.08)"), display: "flex", flexDirection: "column", height: "100%", ...S }}>

      {/* ── Header ── */}
      <div style={{ padding: "18px 16px 14px", borderBottom: border("rgba(255,255,255,0.08)") }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <div style={{ background: "#00D4AA", borderRadius: 7, padding: "4px 5px", display: "flex" }}>
            <Truck size={14} color="#0F1117" strokeWidth={2} />
          </div>
          <span style={{ color: "#FFF", fontWeight: 700, fontSize: 16 }}>RouteOptimizer</span>
        </div>
        <p style={{ color: "#6B7280", fontSize: 11, margin: 0 }}>Multi-truck delivery planner</p>
      </div>

      <div className="ro-scroll" style={{ flex: 1, overflowY: "auto", padding: "12px 12px 0" }}>

        {/* ── Add Stop Form ── */}
        <div style={{ background: formError ? "transparent" : "#1A1D27", borderRadius: 9, padding: 10, marginBottom: 10, border: formError ? "1px solid rgba(248,113,113,0.4)" : "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#0F1117", borderRadius: 6, padding: "6px 8px", marginBottom: 6, border: `1px solid ${formError ? "rgba(248,113,113,0.3)" : "rgba(255,255,255,0.06)"}` }}>
            <MapPin size={12} color={formError ? "#F87171" : "#6B7280"} strokeWidth={1.5} />
            <input
              value={addr} onChange={e => setAddr(e.target.value)}
              onBlur={handleAddrBlur}
              placeholder="Enter address or click map..."
              style={{ flex: 1, background: "transparent", border: "none", color: formError ? "#F87171" : "#E5E7EB", fontSize: 11, outline: "none", ...S }}
            />
            {geocoding && <Loader2 size={11} color="#00D4AA" className="ro-spinner" />}
          </div>
          <div style={{ display: "flex", gap: 5, marginBottom: 7 }}>
            <input type="number" value={lat} onChange={e => setLat(e.target.value)} placeholder="Lat" style={numInputStyle} />
            <input type="number" value={lng} onChange={e => setLng(e.target.value)} placeholder="Lng" style={numInputStyle} />
          </div>
          <button
            onClick={handleAddStop}
            disabled={addingStop || !isLive}
            style={{ width: "100%", height: 34, background: formError ? "rgba(248,113,113,0.15)" : (!isLive ? "rgba(255,255,255,0.05)" : "#00D4AA"), borderRadius: 6, border: formError ? "1px solid rgba(248,113,113,0.3)" : "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, cursor: isLive ? "pointer" : "not-allowed" }}
          >
            {addingStop
              ? <Loader2 size={12} color="#0F1117" />
              : <><Truck size={11} color={isLive ? "#0F1117" : "#6B7280"} /><Plus size={11} color={isLive ? "#0F1117" : "#6B7280"} /></>
            }
            <span style={{ color: isLive ? (formError ? "#F87171" : "#0F1117") : "#6B7280", fontSize: 11.5, fontWeight: 700 }}>
              {addingStop ? "Adding..." : formError ? "Fix errors first" : !isLive ? "Connect API to add stops" : "Add Stop"}
            </span>
          </button>
        </div>

        {/* ── Stops Section ── */}
        <div style={{ marginBottom: 10 }}>
          <button onClick={() => setStopsOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", background: "#1A1D27", borderRadius: 7, border: border("rgba(255,255,255,0.06)"), cursor: "pointer", marginBottom: stopsOpen ? 6 : 0 }}>
            <span style={{ color: "#00D4AA", fontSize: 10.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "1.5px" }}>Delivery Stops</span>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ color: "#6B7280", fontSize: 11, background: "rgba(255,255,255,0.07)", borderRadius: 10, padding: "1px 7px" }}>{stops.length}</span>
              <ChevronDown size={13} color="#6B7280" style={{ transform: stopsOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
            </div>
          </button>

          {stopsOpen && stops.map((stop: any, idx: number) => {
            const isDragging = draggingStop === stop.id;
            const isActive   = activeStop  === stop.id;
            const isHovered  = hoveredStop === stop.id;
            const truckId    = stop.truckId || stop.truck || 1;
            const meta       = TRUCK_META[truckId] || TRUCK_META[1];
            const isDeleting = deletingId === String(stop.id);

            return (
              <div key={stop.id}
                onClick={() => setActiveStop(stop.id)}
                onMouseEnter={() => setHovered(stop.id)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  display: "flex", alignItems: "center", gap: 6, padding: "7px 8px 7px 4px", borderRadius: 7, marginBottom: 2, cursor: "pointer",
                  background: isDragging ? "#252840" : isActive ? "rgba(0,212,170,0.07)" : isHovered ? "rgba(255,255,255,0.03)" : "transparent",
                  borderLeft: isActive ? "2.5px solid #00D4AA" : isDragging ? "2.5px solid rgba(255,255,255,0.18)" : "2.5px solid transparent",
                  border: isActive ? "1px solid rgba(0,212,170,0.2)" : isDragging ? "1px solid rgba(255,255,255,0.10)" : "1px solid transparent",
                  borderLeftWidth: 2.5,
                  transform: isDragging ? "rotate(2deg) scale(1.03)" : "none",
                  boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.5)" : "none",
                  opacity: isDeleting ? 0.45 : 1, transition: "opacity 0.25s",
                }}>
                <GripVertical size={11} color={isDragging ? "#6B7280" : "#374151"} strokeWidth={1.5} style={{ flexShrink: 0 }} />
                <div style={{ width: 20, height: 20, borderRadius: "50%", background: meta.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 700, color: "#0F1117", flexShrink: 0 }}>
                  {String(idx + 1).padStart(2, "0")}
                </div>
                <span style={{ flex: 1, color: isActive ? "#E5E7EB" : "#9CA3AF", fontSize: 11.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {stop.address}
                </span>
                {(isHovered || isDeleting) && isLive && (
                  <button onClick={(e) => handleDeleteStop(stop.id, e)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, flexShrink: 0 }}>
                    {isDeleting
                      ? <Loader2 size={12} color="#F87171" />
                      : <Trash2 size={12} color="#F87171" strokeWidth={1.5} />
                    }
                  </button>
                )}
                {isDragging && <span style={{ fontSize: 9, color: "#6B7280", background: "rgba(255,255,255,0.06)", borderRadius: 4, padding: "1px 5px", flexShrink: 0 }}>dragging</span>}
              </div>
            );
          })}
        </div>

        {/* ── Truck Fleet ── */}
        <div style={{ marginBottom: 10 }}>
          <button onClick={() => setFleetOpen(o => !o)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 10px", background: "#1A1D27", borderRadius: 7, border: border("rgba(255,255,255,0.06)"), cursor: "pointer", marginBottom: fleetOpen ? 8 : 0 }}>
            <span style={{ color: "#9CA3AF", fontSize: 10.5, fontWeight: 600, textTransform: "uppercase", letterSpacing: "1.2px" }}>Truck Fleet</span>
            <ChevronDown size={13} color="#6B7280" style={{ transform: fleetOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
          </button>
          {fleetOpen && (
            <>
              <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                {Array.from({ length: truckCount }, (_, i) => i + 1).map(t => {
                  const meta = TRUCK_META[t] || TRUCK_META[1];
                  const cnt  = stopsByTruck(t);
                  const isSel = selectedTruck === t;
                  return (
                    <div key={t} onClick={() => setTruck(t)} style={{ background: "#1A1D27", borderRadius: 8, padding: "8px 10px", textAlign: "center", border: isSel ? "1px solid rgba(0,212,170,0.4)" : border("rgba(255,255,255,0.07)"), boxShadow: isSel ? "0 0 0 1px rgba(0,212,170,0.12)" : "none", minWidth: 68, cursor: "pointer" }}>
                      <div style={{ width: 26, height: 6, background: meta.color, borderRadius: 4, margin: "0 auto 7px", boxShadow: `0 0 6px ${meta.color}66` }} />
                      <div style={{ color: "#9CA3AF", fontSize: 10.5, marginBottom: 5 }}>{meta.label}</div>
                      <div style={{ display: "inline-block", background: "rgba(255,255,255,0.07)", borderRadius: 8, padding: "1px 6px", color: "#6B7280", fontSize: 10 }}>{cnt} stops</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={{ color: "#6B7280", fontSize: 11.5, flex: 1 }}>Number of trucks</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button onClick={() => onTruckCountChange?.(Math.max(1, truckCount - 1))} style={{ width: 24, height: 24, borderRadius: 6, background: "#222536", border: border("rgba(255,255,255,0.08)"), color: "#9CA3AF", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <Minus size={11} />
                  </button>
                  <span style={{ color: "#FFF", fontSize: 14, fontWeight: 700, minWidth: 18, textAlign: "center" }}>{truckCount}</span>
                  <button onClick={() => onTruckCountChange?.(Math.min(6, truckCount + 1))} style={{ width: 24, height: 24, borderRadius: 6, background: "#222536", border: border("rgba(255,255,255,0.08)"), color: "#9CA3AF", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <Plus size={11} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Optimize Button ── */}
      <div style={{ padding: "12px 12px 16px", borderTop: border("rgba(255,255,255,0.07)") }}>
        <button
          onClick={optimizeState === "default" ? onOptimize : undefined}
          disabled={optimizeState === "loading"}
          style={{ width: "100%", height: 44, borderRadius: 8, border: "none", cursor: optimizeState === "loading" ? "not-allowed" : "pointer",
            background: optimizeState === "success" ? "linear-gradient(135deg,#059669,#00D4AA)" : "linear-gradient(135deg,#00D4AA,#00B8D9)",
            display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", boxShadow: "0 4px 16px rgba(0,212,170,0.28)", ...S }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            {optimizeState === "loading"
              ? <div className="ro-spinner" style={{ width: 14, height: 14 }} />
              : optimizeState === "success"
              ? <CheckCircle2 size={14} color="#0F1117" />
              : <Zap size={14} color="#0F1117" fill="#0F1117" />
            }
            <span style={{ color: "#0F1117", fontWeight: 700, fontSize: 13 }}>
              {optimizeState === "loading" ? "Optimizing..." : optimizeState === "success" ? "Routes Optimized!" : "Optimize Routes"}
            </span>
          </div>
          {optimizeState !== "loading" && <ArrowRight size={13} color="#0F1117" />}
        </button>
        <p style={{ color: "#374151", fontSize: 10, margin: "7px 0 0", textAlign: "center" }}>
          Uses nearest-neighbour + 2-opt algorithm
        </p>
      </div>
    </div>
  );
}
