// X-Ray SDK - Step Class
// Represents a single step in a decision pipeline

import { generateStepId } from './utils/id';
import type {
    StepData,
    StepType,
    StepIO,
    FilterConfig,
    CandidateEvaluation,
    FilterResult,
} from './types';

export class Step {
    private id: string;
    private name: string;
    private type: StepType;
    private order: number;
    private startedAt: string;
    private endedAt?: string;
    private input: StepIO;
    private output?: StepIO;
    private reasoning?: string;
    private filtersApplied?: FilterConfig[];
    private evaluations: CandidateEvaluation[] = [];
    private error?: { message: string; stack?: string };

    constructor(
        name: string,
        type: StepType,
        order: number,
        input: StepIO,
        filters?: FilterConfig[]
    ) {
        this.id = generateStepId();
        this.name = name;
        this.type = type;
        this.order = order;
        this.startedAt = new Date().toISOString();
        this.input = input;
        this.filtersApplied = filters;
    }

    /**
     * Set the output of this step
     */
    setOutput(output: StepIO): this {
        this.output = output;
        return this;
    }

    /**
     * Set the reasoning/explanation for this step's decision
     */
    setReasoning(reasoning: string): this {
        this.reasoning = reasoning;
        return this;
    }

    /**
     * Add a candidate evaluation (for filter/rank steps)
     */
    evaluate(
        candidateId: string,
        label: string,
        result: {
            qualified: boolean;
            score?: number;
            filterResults?: Record<string, FilterResult>;
            metadata?: Record<string, unknown>;
        }
    ): this {
        this.evaluations.push({
            id: candidateId,
            label,
            ...result,
        });
        return this;
    }

    /**
     * Mark this step as failed with an error
     */
    fail(error: Error): this {
        this.error = {
            message: error.message,
            stack: error.stack,
        };
        return this.end();
    }

    /**
     * End this step and record the end time
     */
    end(): this {
        this.endedAt = new Date().toISOString();
        return this;
    }

    /**
     * Get the duration of this step in milliseconds
     */
    getDuration(): number | undefined {
        if (!this.endedAt) return undefined;
        return new Date(this.endedAt).getTime() - new Date(this.startedAt).getTime();
    }

    /**
     * Convert to plain object for serialization
     */
    toJSON(): StepData {
        return {
            id: this.id,
            name: this.name,
            type: this.type,
            order: this.order,
            startedAt: this.startedAt,
            endedAt: this.endedAt,
            duration: this.getDuration(),
            input: this.input,
            output: this.output,
            reasoning: this.reasoning,
            filtersApplied: this.filtersApplied,
            evaluations: this.evaluations.length > 0 ? this.evaluations : undefined,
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

    getEvaluations(): CandidateEvaluation[] {
        return this.evaluations;
    }

    getQualifiedCount(): number {
        return this.evaluations.filter((e) => e.qualified).length;
    }

    getFailedCount(): number {
        return this.evaluations.filter((e) => !e.qualified).length;
    }
}
