// API Route: GET /api/traces - List all traces
// API Route: POST /api/traces - Run demo and create new trace

import { NextRequest, NextResponse } from 'next/server';
import { getXRay } from '@/lib/xray';
import { runCompetitorPipeline } from '@/lib/demo/competitor-pipeline';

export async function GET() {
    try {
        const xray = getXRay();
        const traces = xray.getAllTraces();

        return NextResponse.json({
            success: true,
            count: traces.length,
            traces: traces.map((trace) => ({
                id: trace.id,
                name: trace.name,
                status: trace.status,
                startedAt: trace.startedAt,
                endedAt: trace.endedAt,
                stepCount: trace.steps.length,
                metadata: trace.metadata,
            })),
        });
    } catch (error) {
        console.error('Failed to get traces:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to get traces' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        // Run the competitor selection pipeline
        const { trace, winner } = await runCompetitorPipeline();

        return NextResponse.json({
            success: true,
            trace,
            winner,
        });
    } catch (error) {
        console.error('Failed to run pipeline:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to run pipeline' },
            { status: 500 }
        );
    }
}
