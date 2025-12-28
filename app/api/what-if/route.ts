// API Route: POST /api/what-if - Run What-If analysis with custom filters

import { NextRequest, NextResponse } from 'next/server';
import {
    runWithCustomFilters,
    getFilterConfig
} from '@/lib/demo/competitor-pipeline';

export async function GET() {
    // Return current filter configuration
    const config = getFilterConfig();
    return NextResponse.json({
        success: true,
        config,
    });
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { minRating, minReviews, priceMultiplierMin, priceMultiplierMax } = body;

        const result = await runWithCustomFilters({
            ...(minRating !== undefined && { minRating }),
            ...(minReviews !== undefined && { minReviews }),
            ...(priceMultiplierMin !== undefined && { priceMultiplierMin }),
            ...(priceMultiplierMax !== undefined && { priceMultiplierMax }),
        });

        return NextResponse.json({
            success: true,
            ...result,
        });
    } catch (error) {
        console.error('Failed to run what-if analysis:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to run what-if analysis' },
            { status: 500 }
        );
    }
}
