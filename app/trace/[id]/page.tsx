'use client';

import { useState, useEffect, use, useCallback } from 'react';
import Link from 'next/link';
import type { TraceData, StepData, CandidateEvaluation } from '@/lib/xray';

interface Props { params: Promise<{ id: string }> }

// Filter breakdown modal for individual candidates
function CandidateDetailModal({
    evaluation,
    onClose
}: {
    evaluation: CandidateEvaluation;
    onClose: () => void;
}) {
    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
            }}
            onClick={onClose}
        >
            <div
                style={{
                    background: 'white',
                    borderRadius: '16px',
                    padding: '24px',
                    maxWidth: '500px',
                    width: '90%',
                    maxHeight: '80vh',
                    overflow: 'auto'
                }}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h3 style={{ margin: 0, fontSize: '18px' }}>{evaluation.label}</h3>
                        <div className="mono-label" style={{ marginTop: '4px' }}>
                            {evaluation.id}
                        </div>
                    </div>
                    <span
                        style={{
                            padding: '4px 12px',
                            borderRadius: '100px',
                            fontSize: '11px',
                            fontWeight: 600,
                            background: evaluation.qualified ? '#DCFCE7' : '#FEE2E2',
                            color: evaluation.qualified ? '#15803D' : '#DC2626'
                        }}
                    >
                        {evaluation.qualified ? 'QUALIFIED' : 'DISQUALIFIED'}
                    </span>
                </div>

                {/* Filter Results Breakdown */}
                {evaluation.filterResults && (
                    <div style={{ marginTop: '16px' }}>
                        <div className="mono-label mb-3">FILTER BREAKDOWN</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {Object.entries(evaluation.filterResults).map(([filterName, result]) => (
                                <div
                                    key={filterName}
                                    style={{
                                        padding: '12px',
                                        borderRadius: '8px',
                                        background: result.passed ? '#F0FDF4' : '#FEF2F2',
                                        border: '1px solid',
                                        borderColor: result.passed ? '#DCFCE7' : '#FEE2E2'
                                    }}
                                >
                                    <div className="flex justify-between items-center">
                                        <span style={{ fontWeight: 600, fontSize: '13px' }}>
                                            {result.passed ? '✓' : '✗'} {filterName.replace(/_/g, ' ').toUpperCase()}
                                        </span>
                                        <span
                                            style={{
                                                fontSize: '11px',
                                                color: result.passed ? '#15803D' : '#DC2626'
                                            }}
                                        >
                                            {result.passed ? 'PASS' : 'FAIL'}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                        {result.detail}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Metadata */}
                {evaluation.metadata && (
                    <div style={{ marginTop: '16px' }}>
                        <div className="mono-label mb-3">PRODUCT DETAILS</div>
                        <div style={{ background: '#F9FAFB', padding: '12px', borderRadius: '8px', fontSize: '13px' }}>
                            {Object.entries(evaluation.metadata).map(([key, value]) => (
                                <div key={key} className="flex justify-between" style={{ padding: '4px 0' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>{key}</span>
                                    <span style={{ fontWeight: 500 }}>
                                        {typeof value === 'number' && key === 'price' ? `$${value.toFixed(2)}` :
                                            typeof value === 'number' && key === 'rating' ? `${value}★` :
                                                typeof value === 'number' && key === 'reviews' ? value.toLocaleString() :
                                                    String(value)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <button
                    onClick={onClose}
                    className="btn-rect w-full"
                    style={{ marginTop: '20px' }}
                >
                    Close
                </button>
            </div>
        </div>
    );
}

// Funnel Visualization Component
function FunnelVisualization({ steps }: { steps: StepData[] }) {
    const funnelData = steps.map((step, idx) => {
        let inputCount = 0;
        let outputCount = 0;

        if (step.type === 'llm') {
            inputCount = 1;
            outputCount = (step.output?.data as { keywords?: string[] })?.keywords?.length || 0;
        } else if (step.type === 'api') {
            inputCount = (step.input?.data as { keywords?: string[] })?.keywords?.length || 0;
            outputCount = (step.output?.data as { candidatesFetched?: number })?.candidatesFetched || 0;
        } else if (step.type === 'filter' || step.type === 'rank') {
            inputCount = step.evaluations?.length || 0;
            outputCount = step.evaluations?.filter(e => e.qualified).length || 0;
        }

        return {
            name: step.name.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
            input: inputCount,
            output: outputCount,
            type: step.type
        };
    });

    const maxValue = Math.max(...funnelData.map(d => Math.max(d.input, d.output)), 1);

    return (
        <div className="paper-card" style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '16px', fontFamily: 'Playfair Display' }}>
                Pipeline Funnel
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {funnelData.map((item, idx) => (
                    <div key={idx}>
                        <div className="flex justify-between items-center mb-2">
                            <span style={{ fontSize: '12px', fontWeight: 500 }}>{item.name}</span>
                            <span className="mono-label" style={{ marginBottom: 0 }}>
                                {item.output} {item.type === 'llm' ? 'keywords' : item.type === 'api' ? 'found' : 'passed'}
                            </span>
                        </div>
                        <div style={{ height: '8px', background: '#E7E5E4', borderRadius: '4px', overflow: 'hidden' }}>
                            <div
                                style={{
                                    height: '100%',
                                    width: `${(item.output / maxValue) * 100}%`,
                                    background: item.type === 'filter' ? 'var(--accent-primary)' : 'var(--text-primary)',
                                    borderRadius: '4px',
                                    transition: 'width 0.5s ease'
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// Failure Attribution Component
function FailureAttribution({ step }: { step: StepData }) {
    if (!step.evaluations || step.evaluations.length === 0) return null;

    const failedEvaluations = step.evaluations.filter(e => !e.qualified);
    if (failedEvaluations.length === 0) return null;

    // Count failures by filter
    const failureCounts: Record<string, number> = {};
    failedEvaluations.forEach(e => {
        if (e.filterResults) {
            Object.entries(e.filterResults).forEach(([filterName, result]) => {
                if (!result.passed) {
                    failureCounts[filterName] = (failureCounts[filterName] || 0) + 1;
                }
            });
        }
    });

    const sortedFailures = Object.entries(failureCounts)
        .sort(([, a], [, b]) => b - a);

    const totalFailures = sortedFailures.reduce((sum, [, count]) => sum + count, 0);

    return (
        <div style={{ marginTop: '16px', padding: '16px', background: '#FEF2F2', borderRadius: '8px' }}>
            <div className="mono-label mb-3" style={{ color: '#DC2626' }}>
                WHY CANDIDATES FAILED ({failedEvaluations.length} disqualified)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {sortedFailures.map(([filterName, count]) => {
                    const percentage = Math.round((count / totalFailures) * 100);
                    return (
                        <div key={filterName}>
                            <div className="flex justify-between items-center mb-1">
                                <span style={{ fontSize: '12px', fontWeight: 500 }}>
                                    {filterName.replace(/_/g, ' ')}
                                </span>
                                <span className="mono-label" style={{ marginBottom: 0, color: '#DC2626' }}>
                                    {count} ({percentage}%)
                                </span>
                            </div>
                            <div style={{ height: '6px', background: '#FECACA', borderRadius: '3px', overflow: 'hidden' }}>
                                <div
                                    style={{
                                        height: '100%',
                                        width: `${percentage}%`,
                                        background: '#DC2626',
                                        borderRadius: '3px'
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// Selected Winner Component
function SelectedWinner({ step }: { step: StepData }) {
    const output = step.output?.data as { selectedCompetitor?: { title: string; price: number; rating: number; reviews: number } };
    const winner = output?.selectedCompetitor;

    if (!winner) return null;

    return (
        <div style={{
            marginTop: '16px',
            padding: '16px',
            background: 'linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)',
            borderRadius: '12px',
            border: '2px solid #22C55E'
        }}>
            <div className="flex items-center gap-2 mb-2">
                <span style={{ fontSize: '20px' }}>🏆</span>
                <span className="mono-label" style={{ marginBottom: 0, color: '#15803D' }}>
                    SELECTED COMPETITOR
                </span>
            </div>
            <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
                {winner.title}
            </div>
            <div className="flex gap-4" style={{ fontSize: '13px' }}>
                <span>${winner.price.toFixed(2)}</span>
                <span>{winner.rating}★</span>
                <span>{winner.reviews.toLocaleString()} reviews</span>
            </div>
        </div>
    );
}

// Filters Applied Display
function FiltersApplied({ filters }: { filters: { name: string; rule: string; value: unknown }[] }) {
    return (
        <div style={{ marginBottom: '16px' }}>
            <div className="mono-label mb-2">FILTERS APPLIED</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {filters.map((filter, idx) => (
                    <div
                        key={idx}
                        style={{
                            padding: '6px 12px',
                            background: '#F5F5F4',
                            borderRadius: '6px',
                            fontSize: '12px'
                        }}
                    >
                        <span style={{ fontWeight: 600 }}>{filter.name.replace(/_/g, ' ')}: </span>
                        <span style={{ color: 'var(--text-secondary)' }}>{filter.rule}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function TraceDetailPage({ params }: Props) {
    const { id } = use(params);
    const [trace, setTrace] = useState<TraceData | null>(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [activeStep, setActiveStep] = useState<string>('');
    const [expandedDetails, setExpandedDetails] = useState<Set<string>>(new Set());
    const [selectedEvaluation, setSelectedEvaluation] = useState<CandidateEvaluation | null>(null);

    // What-If State
    const [whatIfRating, setWhatIfRating] = useState(3.8);
    const [whatIfReviews, setWhatIfReviews] = useState(100);
    const [whatIfResult, setWhatIfResult] = useState<{ passCount: number; failCount: number } | null>(null);
    const [whatIfLoading, setWhatIfLoading] = useState(false);

    useEffect(() => {
        setLoading(true);
        fetch(`/api/traces/${id}`)
            .then(r => r.json())
            .then(d => {
                if (d.success && d.trace) {
                    setTrace(d.trace);
                    if (d.trace.steps.length > 0) setActiveStep(d.trace.steps[0].id);
                } else {
                    setNotFound(true);
                }
            })
            .catch(() => setNotFound(true))
            .finally(() => setLoading(false));
    }, [id]);

    // Real What-If analysis
    const runWhatIf = useCallback(async () => {
        setWhatIfLoading(true);
        try {
            const res = await fetch('/api/what-if', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    minRating: whatIfRating,
                    minReviews: whatIfReviews
                })
            });
            const data = await res.json();
            if (data.success) {
                setWhatIfResult({ passCount: data.passCount, failCount: data.failCount });
            }
        } catch (error) {
            console.error('What-If failed:', error);
        }
        setWhatIfLoading(false);
    }, [whatIfRating, whatIfReviews]);

    // Run What-If on parameter change
    useEffect(() => {
        const timer = setTimeout(runWhatIf, 300);
        return () => clearTimeout(timer);
    }, [runWhatIf]);

    // Loading state
    if (loading) {
        return (
            <div className="page-wrapper" style={{ textAlign: 'center', paddingTop: '100px' }}>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
                <div className="mono-label">Loading trace...</div>
            </div>
        );
    }

    // Not found state
    if (notFound || !trace) {
        return (
            <div className="page-wrapper" style={{ textAlign: 'center', paddingTop: '100px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
                <h2 style={{ marginBottom: '8px' }}>Trace Not Found</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                    The trace "{id}" doesn't exist or has been cleared from memory.
                </p>
                <Link href="/" className="btn-rect">
                    ← Return to Dashboard
                </Link>
            </div>
        );
    }

    const currentPass = trace.steps.find(s => s.type === 'filter')?.evaluations?.filter(e => e.qualified).length || 0;
    const traceDuration = trace.endedAt
        ? new Date(trace.endedAt).getTime() - new Date(trace.startedAt).getTime()
        : null;

    const toggleDetails = (id: string) => {
        const newSet = new Set(expandedDetails);
        newSet.has(id) ? newSet.delete(id) : newSet.add(id);
        setExpandedDetails(newSet);
    };

    const scrollToStep = (stepId: string) => {
        setActiveStep(stepId);
        document.getElementById(stepId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    return (
        <>
            {/* Candidate Detail Modal */}
            {selectedEvaluation && (
                <CandidateDetailModal
                    evaluation={selectedEvaluation}
                    onClose={() => setSelectedEvaluation(null)}
                />
            )}

            <div className="page-wrapper" style={{ maxWidth: '100%', padding: '40px 32px', display: 'grid', gridTemplateColumns: '220px 1fr 300px', gap: '40px', alignItems: 'start' }}>

                {/* 1. LEFT: Progress Tracker (Sticky) */}
                <div style={{ position: 'sticky', top: '40px' }}>
                    <Link href="/" className="btn-outline-rect mb-8 w-full" style={{ justifyContent: 'flex-start' }}>← Return Trace List</Link>

                    <div className="mono-label mb-3" style={{ color: 'var(--text-tertiary)' }}>TRACE PROGRESS</div>
                    <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '0' }}>
                        {trace.steps.map((step) => (
                            <div
                                key={step.id}
                                onClick={() => scrollToStep(step.id)}
                                style={{
                                    padding: '12px 16px',
                                    fontSize: '13px',
                                    color: activeStep === step.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                                    fontWeight: activeStep === step.id ? 600 : 400,
                                    borderLeft: '2px solid',
                                    borderColor: activeStep === step.id ? 'var(--text-primary)' : 'transparent',
                                    marginLeft: '-1px',
                                    cursor: 'pointer',
                                    background: activeStep === step.id ? 'rgba(0,0,0,0.02)' : 'transparent',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {step.name.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                            </div>
                        ))}
                    </div>

                    {/* Trace Stats */}
                    <div style={{ marginTop: '24px', padding: '16px', background: '#F5F5F4', borderRadius: '12px' }}>
                        <div className="mono-label mb-2">TRACE STATS</div>
                        <div style={{ fontSize: '13px' }}>
                            <div className="flex justify-between" style={{ marginBottom: '8px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Duration</span>
                                <span style={{ fontWeight: 600 }}>{traceDuration}ms</span>
                            </div>
                            <div className="flex justify-between" style={{ marginBottom: '8px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Steps</span>
                                <span style={{ fontWeight: 600 }}>{trace.steps.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span style={{ color: 'var(--text-secondary)' }}>Status</span>
                                <span style={{
                                    fontWeight: 600,
                                    color: trace.status === 'completed' ? '#15803D' : trace.status === 'failed' ? '#DC2626' : 'var(--text-primary)'
                                }}>
                                    {trace.status}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. CENTER: Step Cards (Scroll) */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

                    {/* Trace Header */}
                    <div className="mb-4">
                        <h1 style={{ marginBottom: '8px' }}>{trace.name}</h1>
                        <div className="flex gap-4 mono-label">
                            <span>{trace.id}</span>
                            <span className="status-pill" style={{ fontSize: '10px' }}>{trace.status}</span>
                        </div>
                    </div>

                    {/* Funnel Visualization */}
                    <FunnelVisualization steps={trace.steps} />

                    {trace.steps.map((step, idx) => (
                        <div key={step.id} id={step.id} className="paper-card">

                            {/* Header */}
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center" style={{ gap: '12px' }}>
                                    <span className="mono-label" style={{ background: '#F5F5F4', padding: '4px 8px', borderRadius: '4px', marginBottom: 0 }}>0{idx + 1}</span>
                                    <h3 style={{ fontSize: '20px', margin: 0 }}>{step.name.split('_').join(' ')}</h3>
                                </div>
                                <div className="mono-label" style={{ marginBottom: 0 }}>{step.duration}ms</div>
                            </div>

                            {/* Filters Applied (for filter steps) */}
                            {step.filtersApplied && step.filtersApplied.length > 0 && (
                                <FiltersApplied filters={step.filtersApplied} />
                            )}

                            {/* Insight */}
                            {step.reasoning && (
                                <div className="insight-block">
                                    {step.reasoning}
                                </div>
                            )}

                            {/* Selected Winner (for filter/rank steps) */}
                            <SelectedWinner step={step} />

                            {/* Failure Attribution */}
                            <FailureAttribution step={step} />

                            {/* Technical Details (Expandable) */}
                            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                                <button
                                    onClick={() => toggleDetails(step.id)}
                                    className="w-full flex justify-between items-center text-secondary hover:text-primary transition-colors"
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontFamily: 'Plus Jakarta Sans', fontWeight: 600, padding: '0' }}
                                >
                                    <span>View Technical Details</span>
                                    <span>{expandedDetails.has(step.id) ? 'Collapse ▲' : 'Expand ▼'}</span>
                                </button>

                                {expandedDetails.has(step.id) && (
                                    <div style={{ marginTop: '16px', background: '#F9FAFB', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                        {/* Input */}
                                        <div className="tech-grid">
                                            <div className="tech-key">INPUT</div>
                                            <pre className="tech-val" style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '11px' }}>{JSON.stringify(step.input, null, 2)}</pre>
                                        </div>
                                        {/* Output */}
                                        <div className="tech-grid" style={{ borderBottom: 'none' }}>
                                            <div className="tech-key">OUTPUT</div>
                                            <pre className="tech-val" style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '11px' }}>{step.output ? JSON.stringify(step.output, null, 2) : 'void'}</pre>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Candidate Results (If applicable) - CLICKABLE */}
                            {step.evaluations && (
                                <div className="mt-4 pt-4 border-t border-subtle">
                                    <div className="mono-label mb-3">
                                        CANDIDATE RESULTS ({step.evaluations.filter(e => e.qualified).length} passed / {step.evaluations.filter(e => !e.qualified).length} failed)
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '8px' }}>
                                        {step.evaluations.map(e => (
                                            <div
                                                key={e.id}
                                                onClick={() => setSelectedEvaluation(e)}
                                                style={{
                                                    padding: '12px',
                                                    background: e.qualified ? '#F0FDF4' : '#FEF2F2',
                                                    border: '1px solid',
                                                    borderColor: e.qualified ? '#DCFCE7' : '#FEE2E2',
                                                    borderRadius: '8px',
                                                    fontSize: '12px',
                                                    cursor: 'pointer',
                                                    transition: 'transform 0.1s, box-shadow 0.1s'
                                                }}
                                                onMouseEnter={ev => {
                                                    (ev.target as HTMLElement).style.transform = 'translateY(-2px)';
                                                    (ev.target as HTMLElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                                                }}
                                                onMouseLeave={ev => {
                                                    (ev.target as HTMLElement).style.transform = 'translateY(0)';
                                                    (ev.target as HTMLElement).style.boxShadow = 'none';
                                                }}
                                            >
                                                <div className="flex justify-between items-center">
                                                    <span style={{ fontWeight: 600 }}>{e.label}</span>
                                                    <span style={{
                                                        fontSize: '10px',
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        background: e.qualified ? '#DCFCE7' : '#FEE2E2',
                                                        color: e.qualified ? '#15803D' : '#DC2626'
                                                    }}>
                                                        {e.qualified ? 'PASS' : 'FAIL'}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                                                    Click for filter breakdown →
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                        </div>
                    ))}
                </div>

                {/* 3. RIGHT: Simulation Lab (Sticky) */}
                <div style={{ position: 'sticky', top: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* What-If Analysis */}
                    <div className="paper-card" style={{ background: '#FFFBEB', borderColor: '#FDE68A' }}>
                        <h3 style={{ fontSize: '18px', marginBottom: '16px', fontFamily: 'Playfair Display' }}>
                            🧪 What-If Analysis
                        </h3>

                        <div className="mb-4">
                            <div className="flex justify-between mb-2 mono-label">
                                <span>Min Rating</span>
                                <span>{whatIfRating.toFixed(1)}★</span>
                            </div>
                            <input
                                type="range" min="1" max="5" step="0.1"
                                value={whatIfRating}
                                onChange={e => setWhatIfRating(parseFloat(e.target.value))}
                                style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                            />
                        </div>

                        <div className="mb-6">
                            <div className="flex justify-between mb-2 mono-label">
                                <span>Min Reviews</span>
                                <span>{whatIfReviews}</span>
                            </div>
                            <input
                                type="range" min="0" max="500" step="10"
                                value={whatIfReviews}
                                onChange={e => setWhatIfReviews(parseInt(e.target.value))}
                                style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                            />
                        </div>

                        <div style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '1px solid #FDE68A' }}>
                            <div className="flex gap-4 text-center">
                                <div className="flex-1">
                                    <div className="mono-label text-tertiary">Current</div>
                                    <div style={{ fontSize: '28px', fontWeight: 600 }}>{currentPass}</div>
                                </div>
                                <div style={{ width: '1px', background: '#E7E5E4' }} />
                                <div className="flex-1">
                                    <div className="mono-label" style={{ color: 'var(--accent-primary)' }}>Projected</div>
                                    <div style={{
                                        fontSize: '28px',
                                        fontWeight: 600,
                                        color: whatIfLoading ? 'var(--text-tertiary)' :
                                            (whatIfResult?.passCount ?? 0) > currentPass ? '#15803D' :
                                                (whatIfResult?.passCount ?? 0) < currentPass ? '#DC2626' :
                                                    'var(--text-primary)'
                                    }}>
                                        {whatIfLoading ? '...' : whatIfResult?.passCount ?? '—'}
                                    </div>
                                </div>
                            </div>
                            {whatIfResult && !whatIfLoading && (
                                <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center' }}>
                                    {(whatIfResult.passCount - currentPass) > 0
                                        ? `+${whatIfResult.passCount - currentPass} more would qualify`
                                        : (whatIfResult.passCount - currentPass) < 0
                                            ? `${currentPass - whatIfResult.passCount} fewer would qualify`
                                            : 'Same number would qualify'}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="paper-card">
                        <h3 style={{ fontSize: '16px', marginBottom: '16px', fontFamily: 'Playfair Display' }}>
                            📊 Quick Stats
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {trace.steps.map((step, idx) => (
                                <div key={idx} className="flex justify-between items-center" style={{ fontSize: '13px' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>
                                        {step.name.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                                    </span>
                                    <span style={{ fontWeight: 500, fontFamily: 'Space Mono', fontSize: '12px' }}>
                                        {step.duration}ms
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </>
    );
}
