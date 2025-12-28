// X-Ray SDK - Trace Class
// Represents a complete execution trace of a decision pipeline

import { generateTraceId } from './utils/id';
import { Step } from './step';
import type {
    TraceData,
    TraceMetadata,
    StepType,
    StepIO,
    FilterConfig,
} from './types';

export interface TraceOptions {
    metadata?: TraceMetadata;
}

export interface StepOptions {
    type: StepType;
    input: StepIO;
    filters?: FilterConfig[];
}

export class Trace {
    private id: string;
    private name: string;
    private startedAt: string;
    private endedAt?: string;
    private status: 'running' | 'completed' | 'failed' = 'running';
    private metadata?: TraceMetadata;
    private steps: Step[] = [];
    private error?: { message: string; stack?: string };
    private stepOrder = 0;

    constructor(name: string, options?: TraceOptions) {
        this.id = generateTraceId();
        this.name = name;
        this.startedAt = new Date().toISOString();
        this.metadata = options?.metadata;
    }

    /**
     * Create a new step in this trace
     */
    step(name: string, options: StepOptions): Step {
        this.stepOrder++;
        const step = new Step(
            name,
            options.type,
            this.stepOrder,
            options.input,
            options.filters
        );
        this.steps.push(step);
        return step;
    }

    /**
     * Convenience method for filter steps
     */
    filterStep(
        name: string,
        options: Omit<StepOptions, 'type'> & { filters: FilterConfig[] }
    ): Step {
        return this.step(name, { ...options, type: 'filter' });
    }

    /**
     * Mark this trace as completed
     */
    end(): this {
        this.endedAt = new Date().toISOString();
        this.status = 'completed';
        return this;
    }

    /**
     * Mark this trace as failed with an error
     */
    fail(error: Error): this {
        this.endedAt = new Date().toISOString();
        this.status = 'failed';
        this.error = {
            message: error.message,
            stack: error.stack,
        };
        return this;
    }

    /**
     * Get the duration of this trace in milliseconds
     */
    getDuration(): number | undefined {
        if (!this.endedAt) return undefined;
        return new Date(this.endedAt).getTime() - new Date(this.startedAt).getTime();
    }

    /**
     * Convert to plain object for serialization
     */
    toJSON(): TraceData {
        return {
            id: this.id,
            name: this.name,
            startedAt: this.startedAt,
            endedAt: this.endedAt,
            status: this.status,
            metadata: this.metadata,
            steps: this.steps.map((step) => step.toJSON()),
            error: this.error,
        };
    }

    // Getters
    getId(): string {
        return this.id;
    }

    getName(): string {
        return this.name;
    }

    getStatus(): 'running' | 'completed' | 'failed' {
        return this.status;
    }

    getSteps(): Step[] {
        return this.steps;
    }

    getStepCount(): number {
        return this.steps.length;
    }
}
