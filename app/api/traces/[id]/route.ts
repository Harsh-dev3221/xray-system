// API Route: GET /api/traces/[id] - Get single trace by ID

import { NextRequest, NextResponse } from 'next/server';
import { getXRay } from '@/lib/xray';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const xray = getXRay();
        const trace = xray.getTrace(id);

        if (!trace) {
            return NextResponse.json(
                { success: false, error: 'Trace not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            trace,
        });
    } catch (error) {
        console.error('Failed to get trace:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to get trace' },
            { status: 500 }
        );
    }
}
