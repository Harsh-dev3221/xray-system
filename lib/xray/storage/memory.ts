// X-Ray SDK - Memory Storage
// In-memory storage adapter for traces
// Uses global variable to persist across Next.js hot reloads

import type { StorageAdapter, TraceData } from '../types';

export class MemoryStorage implements StorageAdapter {
    private traces: Map<string, TraceData>;

    constructor(existingTraces?: Map<string, TraceData>) {
        this.traces = existingTraces || new Map();
    }

    save(trace: TraceData): void {
        this.traces.set(trace.id, trace);
    }

    get(id: string): TraceData | undefined {
        return this.traces.get(id);
    }

    getAll(): TraceData[] {
        return Array.from(this.traces.values()).sort(
            (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
        );
    }

    clear(): void {
        this.traces.clear();
    }

    count(): number {
        return this.traces.size;
    }

    getInternalMap(): Map<string, TraceData> {
        return this.traces;
    }
}

// Global storage that persists across Next.js hot reloads
// This works because globalThis persists in the Node.js runtime

declare global {
    // eslint-disable-next-line no-var
    var __xrayStorage: Map<string, TraceData> | undefined;
}

export function getGlobalStorage(): MemoryStorage {
    if (!globalThis.__xrayStorage) {
        globalThis.__xrayStorage = new Map();
    }
    return new MemoryStorage(globalThis.__xrayStorage);
}

export function resetGlobalStorage(): void {
    globalThis.__xrayStorage = new Map();
}
