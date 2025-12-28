// X-Ray SDK - Public Exports
// This is the main entry point for consumers of the SDK

// Main classes
export { XRay, getXRay, resetXRay } from './xray';
export { Trace } from './trace';
export { Step } from './step';

// Storage
export { MemoryStorage, getGlobalStorage, resetGlobalStorage } from './storage/memory';

// Types
export type {
    XRayConfig,
    TraceData,
    TraceMetadata,
    StepData,
    StepType,
    StepIO,
    FilterConfig,
    FilterResult,
    CandidateEvaluation,
    ErrorData,
    StorageAdapter,
    FunnelData,
    FailureBreakdown,
} from './types';

// Re-export options types
export type { TraceOptions, StepOptions } from './trace';
