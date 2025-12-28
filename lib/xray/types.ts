// X-Ray SDK - Type Definitions
// Core data structures for decision tracing

// ============================================
// TRACE TYPES
// ============================================

export interface XRayConfig {
  storage?: 'memory' | 'file';
  filePath?: string;
}

export interface TraceMetadata {
  [key: string]: unknown;
}

export interface TraceData {
  id: string;
  name: string;
  startedAt: string;
  endedAt?: string;
  status: 'running' | 'completed' | 'failed';
  metadata?: TraceMetadata;
  steps: StepData[];
  error?: ErrorData;
}

// ============================================
// STEP TYPES
// ============================================

export type StepType = 'llm' | 'api' | 'filter' | 'rank' | 'transform' | 'custom';

export interface StepIO {
  summary: string;
  data: Record<string, unknown>;
}

export interface StepData {
  id: string;
  name: string;
  type: StepType;
  order: number;
  startedAt: string;
  endedAt?: string;
  duration?: number;
  input: StepIO;
  output?: StepIO;
  reasoning?: string;
  filtersApplied?: FilterConfig[];
  evaluations?: CandidateEvaluation[];
  error?: ErrorData;
}

export interface StepOptions {
  type: StepType;
  input: StepIO;
  filters?: FilterConfig[];
}

// ============================================
// FILTER & EVALUATION TYPES
// ============================================

export interface FilterConfig {
  name: string;
  rule: string;
  value: unknown;
}

export interface FilterResult {
  passed: boolean;
  detail: string;
  value?: unknown;
  threshold?: unknown;
}

export interface CandidateEvaluation {
  id: string;
  label: string;
  qualified: boolean;
  score?: number;
  filterResults?: Record<string, FilterResult>;
  metadata?: Record<string, unknown>;
}

// ============================================
// ERROR TYPES
// ============================================

export interface ErrorData {
  message: string;
  stack?: string;
}

// ============================================
// STORAGE INTERFACE
// ============================================

export interface StorageAdapter {
  save(trace: TraceData): void;
  get(id: string): TraceData | undefined;
  getAll(): TraceData[];
  clear(): void;
}

// ============================================
// AGGREGATED DATA (For Dashboard Charts)
// ============================================

export interface FunnelData {
  stepName: string;
  inputCount: number;
  outputCount: number;
}

export interface FailureBreakdown {
  filterName: string;
  count: number;
  percentage: number;
}
