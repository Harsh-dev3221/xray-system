'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface TraceSummary {
  id: string;
  name: string;
  status: string;
  startedAt: string;
  stepCount: number;
  endedAt?: string;
}

export default function HomePage() {
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetch('/api/traces').then(r => r.json()).then(d => d.success && setTraces(d.traces)).finally(() => setLoading(false));
  }, []);

  const runDemo = async () => {
    setRunning(true);
    await fetch('/api/traces', { method: 'POST' });
    const res = await fetch('/api/traces');
    const data = await res.json();
    setTraces(data.traces);
    setRunning(false);
  };

  const successRate = traces.length > 0
    ? Math.round((traces.filter(t => t.status === 'completed').length / traces.length) * 100)
    : 0;

  const avgSteps = traces.length > 0
    ? Math.round(traces.reduce((sum, t) => sum + t.stepCount, 0) / traces.length)
    : 0;

  return (
    <div className="page-wrapper">
      {/* HEADER */}
      <header className="mb-12 flex items-end justify-between">
        <div>
          <h1 className="hero-title" style={{ fontSize: '56px', marginBottom: '12px' }}>X-Ray</h1>
          <p style={{
            color: 'var(--text-secondary)',
            fontSize: '20px',
            fontFamily: 'Playfair Display, serif',
            fontStyle: 'italic',
            lineHeight: 1.4
          }}>
            Decision Observability &<br />Transparency Layer
          </p>
          <p style={{
            marginTop: '16px',
            fontSize: '14px',
            color: 'var(--text-tertiary)',
            maxWidth: '400px'
          }}>
            Debug non-deterministic, multi-step algorithmic systems. See not just what happened, but <strong style={{ color: 'var(--text-secondary)' }}>why</strong> decisions were made.
          </p>
        </div>
        <button onClick={runDemo} disabled={running} className="btn-rect" style={{ height: '52px', padding: '0 28px' }}>
          <span>{running ? 'Running Pipeline...' : 'Run Demo Pipeline'}</span>
          <span style={{ fontSize: '18px' }}>→</span>
        </button>
      </header>

      {/* STATS - BENTO GRID */}
      <div className="bento-grid mb-12">
        <div className="bento-box">
          <div className="mono-label">Total Traces</div>
          <div style={{ fontSize: '48px', fontWeight: 600 }}>{traces.length}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
            Pipeline executions logged
          </div>
        </div>
        <div className="bento-box" style={{ background: successRate >= 90 ? '#DCFCE7' : successRate >= 50 ? '#FEF3C7' : '#FEE2E2' }}>
          <div className="mono-label" style={{ color: successRate >= 90 ? '#15803D' : successRate >= 50 ? '#92400E' : '#DC2626' }}>Success Rate</div>
          <div style={{ fontSize: '48px', fontWeight: 600, color: successRate >= 90 ? '#15803D' : successRate >= 50 ? '#92400E' : '#DC2626' }}>
            {successRate}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
            {traces.filter(t => t.status === 'completed').length} completed, {traces.filter(t => t.status === 'failed').length} failed
          </div>
        </div>
        <div className="bento-box" style={{ background: 'white', border: '1px solid var(--border)' }}>
          <div className="mono-label">Avg. Steps/Trace</div>
          <div style={{ fontSize: '48px', fontWeight: 600 }}>{avgSteps}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
            Decision points per execution
          </div>
        </div>
        <div className="bento-box" style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
          <div className="mono-label" style={{ color: '#1D4ED8' }}>System Status</div>
          <div style={{ fontSize: '24px', fontWeight: 500, color: '#1D4ED8' }}>
            <span style={{ display: 'inline-block', width: '8px', height: '8px', background: '#22C55E', borderRadius: '50%', marginRight: '8px' }}></span>
            Operational
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '8px' }}>
            In-memory storage active
          </div>
        </div>
      </div>

      {/* FEATURE HIGHLIGHTS */}
      <div style={{ marginBottom: '48px', padding: '24px', background: '#FFFBEB', borderRadius: '16px', border: '1px solid #FDE68A' }}>
        <div className="flex items-center gap-3 mb-4">
          <span style={{ fontSize: '24px' }}>✨</span>
          <h3 style={{ margin: 0, fontFamily: 'Playfair Display', fontSize: '18px' }}>Key Features</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div style={{ fontSize: '13px' }}>
            <strong>Filter Breakdown</strong><br />
            <span style={{ color: 'var(--text-secondary)' }}>Click any candidate to see exactly why it passed/failed each filter</span>
          </div>
          <div style={{ fontSize: '13px' }}>
            <strong>What-If Analysis</strong><br />
            <span style={{ color: 'var(--text-secondary)' }}>Adjust thresholds and instantly see projected impact</span>
          </div>
          <div style={{ fontSize: '13px' }}>
            <strong>Funnel Visualization</strong><br />
            <span style={{ color: 'var(--text-secondary)' }}>See how candidates narrow through each pipeline stage</span>
          </div>
          <div style={{ fontSize: '13px' }}>
            <strong>5-Step Pipeline</strong><br />
            <span style={{ color: 'var(--text-secondary)' }}>Keywords → Search → Filter → LLM Relevance → Ranking</span>
          </div>
        </div>
      </div>

      {/* RECENT TRACES */}
      <div className="flex items-center justify-between mb-8">
        <h3 style={{ fontSize: '24px', fontFamily: 'Playfair Display, serif', fontStyle: 'italic' }}>Recent Traces</h3>
        <button className="btn-outline-rect" onClick={() => window.location.reload()}>Refresh List</button>
      </div>

      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="text-center py-12 mono-label">Loading workspace...</div>
        ) : traces.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '48px',
            background: 'var(--bg-secondary)',
            borderRadius: '16px'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
            <div style={{ fontSize: '18px', fontWeight: 500, marginBottom: '8px' }}>No traces yet</div>
            <div style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
              Click "Run Demo Pipeline" to generate your first trace
            </div>
            <button onClick={runDemo} disabled={running} className="btn-rect">
              {running ? 'Running...' : 'Run Demo Pipeline'} →
            </button>
          </div>
        ) : traces.map(trace => {
          const duration = trace.endedAt
            ? new Date(trace.endedAt).getTime() - new Date(trace.startedAt).getTime()
            : null;

          return (
            <div key={trace.id} className="paper-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div className="flex items-center gap-6">
                <div style={{
                  width: '50px', height: '50px',
                  background: trace.status === 'completed' ? '#DCFCE7' : trace.status === 'failed' ? '#FEE2E2' : 'var(--bg-secondary)',
                  borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px'
                }}>
                  {trace.status === 'completed' ? '✓' : trace.status === 'failed' ? '✗' : '⏳'}
                </div>
                <div>
                  <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>{trace.name}</div>
                  <div className="mono-label" style={{ marginBottom: 0 }}>
                    {new Date(trace.startedAt).toLocaleString()} • {trace.stepCount} Steps
                    {duration && ` • ${duration}ms`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <span className={`status-pill`} style={{
                  background: trace.status === 'completed' ? '#DCFCE7' : trace.status === 'failed' ? '#FEE2E2' : '#FEF3C7',
                  color: trace.status === 'completed' ? '#15803D' : trace.status === 'failed' ? '#DC2626' : '#92400E'
                }}>
                  {trace.status.toUpperCase()}
                </span>
                <Link href={`/trace/${trace.id}`} className="btn-rect" style={{ height: '36px', padding: '0 16px', fontSize: '13px' }}>
                  View Analysis →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
