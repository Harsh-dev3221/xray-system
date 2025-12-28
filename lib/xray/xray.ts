// X-Ray SDK - Main Facade Class
// Entry point for the X-Ray debugging library

import { Trace, TraceOptions } from './trace';
import { MemoryStorage, getGlobalStorage } from './storage/memory';
import type { XRayConfig, TraceData, StorageAdapter } from './types';

export class XRay {
    private storage: StorageAdapter;

    constructor(config?: XRayConfig) {
        // For now, only memory storage is implemented
        this.storage = getGlobalStorage();
    }

    /**
     * Start a new trace
     */
    startTrace(name: string, options?: TraceOptions): Trace {
        return new Trace(name, options);
    }

    /**
     * Save a completed trace to storage
     */
    saveTrace(trace: Trace): TraceData {
        const data = trace.toJSON();
        this.storage.save(data);
        return data;
    }

    /**
     * Get a trace by ID
     */
    getTrace(id: string): TraceData | undefined {
        return this.storage.get(id);
    }

    /**
     * Get all traces
     */
    getAllTraces(): TraceData[] {
        return this.storage.getAll();
    }

    /**
     * Clear all traces
     */
    clearTraces(): void {
        this.storage.clear();
    }

    /**
     * Get the storage adapter (for advanced usage)
     */
    getStorage(): StorageAdapter {
        return this.storage;
    }
}

// Global singleton instance
let globalXRay: XRay | null = null;

export function getXRay(config?: XRayConfig): XRay {
    if (!globalXRay) {
        globalXRay = new XRay(config);
    }
    return globalXRay;
}

export function resetXRay(): void {
    globalXRay = null;
}
