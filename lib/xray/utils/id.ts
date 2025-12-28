// Simple UUID generator (no dependencies)

export function generateId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export function generateTraceId(): string {
    return `trace_${generateId().split('-')[0]}`;
}

export function generateStepId(): string {
    return `step_${generateId().split('-')[0]}`;
}
