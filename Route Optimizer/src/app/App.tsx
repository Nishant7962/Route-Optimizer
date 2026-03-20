import React, { useState, useEffect, useCallback } from 'react';
import { LeftPanel } from './components/LeftPanel';
import { CenterPanel } from './components/CenterPanel';
import { RightPanel } from './components/RightPanel';
import { ComponentSheet } from './components/ComponentSheet';
import {
  fetchDevToken, createSession, getSession, updateSession,
  startOptimization, getRoutes, exportPDF, shareRoute,
  getToken, getSessionId, setSessionId, loadSampleStops,
} from '../lib/api';
import {
  connectSocket, onOptimizationProgress, onOptimizationCompleted, onOptimizationFailed,
} from '../lib/socket';

type View = 'dashboard' | 'component-sheet';
type OptimizeState = 'default' | 'loading' | 'success';

const S: React.CSSProperties = { fontFamily: 'Inter, sans-serif' };

async function ensureAuth(): Promise<string> {
  let token = getToken();
  if (!token) {
    token = await fetchDevToken();
  }
  return token;
}

async function ensureSession(depotLat: number, depotLng: number): Promise<string> {
  let sessionId = getSessionId();
  if (!sessionId) {
    const { sessionId: id } = await createSession({
      depotAddress: 'Pune Railway Station',
      depotLat, depotLng,
      truckCount: 3,
      name: 'Morning Delivery Run',
    });
    setSessionId(id);
    return id;
  }
  return sessionId;
}

export default function App() {
  const [view, setView] = useState<View>('dashboard');
  const [optimizeState, setOptimizeState] = useState<OptimizeState>('default');
  const [sessionId, setSId] = useState<string | null>(null);
  const [session, setSession] = useState<any>(null);
  const [stops, setStops] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [backendUp, setBackendUp] = useState<boolean | null>(null);

  // ── Bootstrap: auth + session ──────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        // Check backend health
        const healthRes = await fetch('http://localhost:8000/health').catch(() => null);
        if (!healthRes?.ok) {
          setBackendUp(false);
          setIsLoading(false);
          return;
        }
        setBackendUp(true);

        await ensureAuth();
        const id = await ensureSession(18.5281, 73.8745);
        setSId(id);

        const state = await getSession(id);
        setSession(state.session);
        setStops(state.stops);
        setTrucks(state.trucks);

        if (state.optimization?.status === 'COMPLETED') {
          const routeData = await getRoutes(id);
          setRoutes(routeData.routes);
          setAnalytics(routeData.analytics);
          setOptimizeState('success');
        }

        // Connect socket
        const socket = connectSocket(id);
        const offProgress = onOptimizationProgress(({ progressPercent, message }) => {
          setProgress(progressPercent);
          setProgressMsg(message);
        });
        const offCompleted = onOptimizationCompleted(async ({ result }) => {
          setRoutes(result.routes);
          setAnalytics(result.analytics);
          setOptimizeState('success');
          setProgress(100);
          // fire confetti
          try {
            const confetti = (await import('canvas-confetti')).default;
            confetti({ particleCount: 130, spread: 70, origin: { y: 0.55 }, colors: ['#00D4AA', '#F59E0B', '#60A5FA'] });
          } catch { /* noop */ }
        });
        const offFailed = onOptimizationFailed(({ error }) => {
          setOptimizeState('default');
          setError(`Optimization failed: ${error}`);
          setTimeout(() => setError(null), 4000);
        });

        return () => { offProgress(); offCompleted(); offFailed(); };
      } catch (err: any) {
        console.warn('Backend init error:', err?.message);
        setBackendUp(false);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Refresh stops/session from API
  const refreshSession = useCallback(async () => {
    if (!sessionId) return;
    const state = await getSession(sessionId);
    setSession(state.session);
    setStops(state.stops);
    setTrucks(state.trucks);
  }, [sessionId]);

  // ── Optimize handler ───────────────────────────────────────────────────────
  const handleOptimize = useCallback(async () => {
    if (!sessionId || !session) return;
    setOptimizeState('loading');
    setProgress(0);
    try {
      await startOptimization(sessionId, {
        algorithm: 'nearest_neighbour_2opt',
        truckCount: session.truckCount,
        depotLat:   session.depotLat,
        depotLng:   session.depotLng,
        optimizationGoal: 'minimize_total_distance',
      });
      // WebSocket will fire optimization:completed
    } catch (err: any) {
      setOptimizeState('default');
      setError(err.message || 'Failed to start optimization');
      setTimeout(() => setError(null), 4000);
    }
  }, [sessionId, session]);

  // ── Update truck count ─────────────────────────────────────────────────────
  const handleTruckCountChange = useCallback(async (count: number) => {
    if (!sessionId) return;
    await updateSession(sessionId, { truckCount: count });
    await refreshSession();
  }, [sessionId, refreshSession]);

  // ── Export PDF ─────────────────────────────────────────────────────────────
  const handleExportPDF = useCallback(async () => {
    if (!sessionId) return;
    try { await exportPDF(sessionId); } catch (e) { console.error(e); }
  }, [sessionId]);

  // ── Share route ────────────────────────────────────────────────────────────
  const handleShareRoute = useCallback(async () => {
    if (!sessionId) return;
    try {
      const { shareUrl } = await shareRoute(sessionId);
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      alert(`Share link copied!\n${shareUrl}`);
    } catch (e) { console.error(e); }
  }, [sessionId]);

  // ── Load sample data ───────────────────────────────────────────────────────
  const handleLoadSamples = useCallback(async () => {
    if (!sessionId) return;
    try {
      await loadSampleStops(sessionId);
      await refreshSession();
    } catch (e) { console.error(e); }
  }, [sessionId, refreshSession]);

  // ── UI ─────────────────────────────────────────────────────────────────────
  const navBtn = (v: View, label: string) => (
    <button
      onClick={() => setView(v)}
      style={{
        padding: '5px 14px', borderRadius: 7, fontFamily: 'Inter, sans-serif', fontSize: 12.5,
        fontWeight: 600, cursor: 'pointer', border: 'none',
        background: view === v ? '#00D4AA' : 'transparent',
        color: view === v ? '#0F1117' : '#6B7280',
        transition: 'all 0.18s',
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#0F1117', overflow: 'hidden', ...S }}>

      {/* ── Top nav bar ── */}
      <div style={{ height: 44, minHeight: 44, background: '#0D0F18', borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', paddingLeft: 16, paddingRight: 16, gap: 6, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginRight: 12 }}>
          <div style={{ width: 24, height: 24, background: '#00D4AA', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🚚</div>
          <span style={{ color: '#FFF', fontWeight: 700, fontSize: 13 }}>RouteOptimizer</span>
        </div>
        {navBtn('dashboard', 'Dashboard')}
        {navBtn('component-sheet', 'Component Sheet')}

        <div style={{ flex: 1 }} />

        {/* Backend status badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: backendUp === false ? 'rgba(248,113,113,0.1)' : backendUp === true ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.05)', borderRadius: 20, padding: '3px 10px', border: `1px solid ${backendUp === false ? 'rgba(248,113,113,0.25)' : backendUp === true ? 'rgba(16,185,129,0.25)' : 'rgba(255,255,255,0.1)'}` }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: backendUp === false ? '#F87171' : backendUp === true ? '#10B981' : '#6B7280' }} />
          <span style={{ color: backendUp === false ? '#F87171' : backendUp === true ? '#10B981' : '#9CA3AF', fontSize: 11, fontWeight: 600 }}>
            {backendUp === null ? 'Connecting...' : backendUp ? 'API Connected' : 'API Offline — Demo Mode'}
          </span>
        </div>

        <span style={{ color: '#374151', fontSize: 11, marginLeft: 8 }}>v2.1.1</span>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div style={{ background: 'rgba(248,113,113,0.12)', borderBottom: '1px solid rgba(248,113,113,0.2)', padding: '7px 16px', color: '#F87171', fontSize: 12, fontWeight: 500 }}>
          ⚠️ {error}
        </div>
      )}

      {/* ── Backend offline banner ── */}
      {backendUp === false && (
        <div style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid rgba(245,158,11,0.2)', padding: '6px 16px', color: '#F59E0B', fontSize: 11 }}>
          ⚡ Backend offline — running in static demo mode. Start the API server at <code style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 4, padding: '1px 6px' }}>http://localhost:8000</code> to enable live data.
        </div>
      )}

      {/* ── Main content ── */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        {view === 'dashboard' ? (
          <div style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
            <LeftPanel
              optimizeState={optimizeState}
              onOptimize={handleOptimize}
              stops={backendUp ? stops : undefined}
              trucks={backendUp ? trucks : undefined}
              sessionId={sessionId}
              onStopsChange={refreshSession}
              onTruckCountChange={handleTruckCountChange}
            />
            <CenterPanel
              optimizeState={optimizeState}
              routes={backendUp && routes.length > 0 ? routes : undefined}
              onExportPDF={handleExportPDF}
              onShareRoute={handleShareRoute}
              stops={backendUp && stops.length > 0 ? stops : undefined}
              session={session}
            />
            <RightPanel
              isOptimizing={optimizeState === 'loading'}
              analytics={backendUp ? analytics : undefined}
              routes={backendUp && routes.length > 0 ? routes : undefined}
              progressPercent={progress}
              progressMessage={progressMsg}
            />
          </div>
        ) : (
          <ComponentSheet />
        )}
      </div>
    </div>
  );
}
