// Competitor Selection Pipeline
// Demonstrates the X-Ray SDK with a 5-step decision pipeline

import { getXRay } from '@/lib/xray';
import type { TraceData, FilterResult } from '@/lib/xray';
import {
    Product,
    prospectProduct,
    mockCandidates,
    mockKeywords
} from './mock-data';

// Filter configuration
const FILTER_CONFIG = {
    priceMultiplierMin: 0.5,
    priceMultiplierMax: 2.0,
    minRating: 3.8,
    minReviews: 100,
};

/**
 * Evaluate a candidate against all filters
 */
function evaluateCandidate(
    candidate: Product,
    reference: Product
): {
    qualified: boolean;
    filterResults: Record<string, FilterResult>;
} {
    const minPrice = reference.price * FILTER_CONFIG.priceMultiplierMin;
    const maxPrice = reference.price * FILTER_CONFIG.priceMultiplierMax;

    const filterResults: Record<string, FilterResult> = {
        price_range: {
            passed: candidate.price >= minPrice && candidate.price <= maxPrice,
            detail:
                candidate.price >= minPrice && candidate.price <= maxPrice
                    ? `$${candidate.price.toFixed(2)} is within $${minPrice.toFixed(2)}-$${maxPrice.toFixed(2)}`
                    : candidate.price < minPrice
                        ? `$${candidate.price.toFixed(2)} is below minimum $${minPrice.toFixed(2)}`
                        : `$${candidate.price.toFixed(2)} exceeds maximum $${maxPrice.toFixed(2)}`,
            value: candidate.price,
            threshold: { min: minPrice, max: maxPrice },
        },
        min_rating: {
            passed: candidate.rating >= FILTER_CONFIG.minRating,
            detail:
                candidate.rating >= FILTER_CONFIG.minRating
                    ? `${candidate.rating}★ ≥ ${FILTER_CONFIG.minRating}★ threshold`
                    : `${candidate.rating}★ < ${FILTER_CONFIG.minRating}★ threshold`,
            value: candidate.rating,
            threshold: FILTER_CONFIG.minRating,
        },
        min_reviews: {
            passed: candidate.reviews >= FILTER_CONFIG.minReviews,
            detail:
                candidate.reviews >= FILTER_CONFIG.minReviews
                    ? `${candidate.reviews.toLocaleString()} reviews ≥ ${FILTER_CONFIG.minReviews} minimum`
                    : `${candidate.reviews} reviews < ${FILTER_CONFIG.minReviews} minimum`,
            value: candidate.reviews,
            threshold: FILTER_CONFIG.minReviews,
        },
        same_category: {
            passed: candidate.category === reference.category,
            detail:
                candidate.category === reference.category
                    ? `Category "${candidate.category}" matches reference`
                    : `Category "${candidate.category}" differs from "${reference.category}"`,
            value: candidate.category,
            threshold: reference.category,
        },
    };

    const qualified = Object.values(filterResults).every((r) => r.passed);

    return { qualified, filterResults };
}

/**
 * Simulate LLM relevance evaluation
 */
function evaluateLLMRelevance(candidate: Product, reference: Product): {
    isCompetitor: boolean;
    confidence: number;
    reason: string;
} {
    // Simulate LLM logic: accessories and non-matching items are false positives
    const title = candidate.title.toLowerCase();
    const isAccessory = title.includes('brush') || title.includes('lid') ||
        title.includes('carrier') || title.includes('strap') ||
        title.includes('cleaning');

    if (isAccessory) {
        return {
            isCompetitor: false,
            confidence: 0.95,
            reason: 'Product appears to be an accessory, not a direct competitor'
        };
    }

    if (candidate.category !== reference.category) {
        return {
            isCompetitor: false,
            confidence: 0.88,
            reason: `Different category (${candidate.category}) indicates non-competitor`
        };
    }

    // Check if it's a similar product type
    const refWords = reference.title.toLowerCase().split(' ');
    const candWords = title.split(' ');
    const commonWords = refWords.filter(w => candWords.includes(w) && w.length > 3);

    if (commonWords.length >= 2) {
        return {
            isCompetitor: true,
            confidence: 0.92,
            reason: `Shares key attributes: ${commonWords.join(', ')}`
        };
    }

    return {
        isCompetitor: true,
        confidence: 0.75,
        reason: 'Same category, appears to be similar product type'
    };
}

/**
 * Calculate ranking score for a candidate
 */
function calculateRankingScore(candidate: Product, reference: Product): {
    totalScore: number;
    breakdown: {
        reviewScore: number;
        ratingScore: number;
        priceProximityScore: number;
    };
} {
    // Normalize scores to 0-1 range
    const maxReviews = 15000; // Assumed max for normalization
    const reviewScore = Math.min(candidate.reviews / maxReviews, 1);

    const ratingScore = (candidate.rating - 3) / 2; // 3-5 range to 0-1

    const priceDiff = Math.abs(candidate.price - reference.price);
    const maxPriceDiff = reference.price; // 100% difference as max
    const priceProximityScore = Math.max(0, 1 - (priceDiff / maxPriceDiff));

    // Weighted combination
    const totalScore = (reviewScore * 0.5) + (ratingScore * 0.3) + (priceProximityScore * 0.2);

    return {
        totalScore: Math.round(totalScore * 100) / 100,
        breakdown: {
            reviewScore: Math.round(reviewScore * 100) / 100,
            ratingScore: Math.round(ratingScore * 100) / 100,
            priceProximityScore: Math.round(priceProximityScore * 100) / 100,
        }
    };
}

/**
 * Run the complete competitor selection pipeline (5 steps)
 */
export async function runCompetitorPipeline(
    prospect: Product = prospectProduct
): Promise<{ trace: TraceData; winner: Product | null }> {
    const xray = getXRay();
    const trace = xray.startTrace('competitor-selection', {
        metadata: {
            prospectAsin: prospect.asin,
            prospectTitle: prospect.title,
            prospectPrice: prospect.price,
        },
    });

    try {
        // ========================================
        // Step 1: Generate Keywords (Mock LLM)
        // ========================================
        const step1 = trace.step('keyword_generation', {
            type: 'llm',
            input: {
                summary: `Product: "${prospect.title}"`,
                data: {
                    title: prospect.title,
                    category: prospect.category,
                    price: prospect.price,
                },
            },
        });

        // Mock LLM processing (instant for demo)

        step1.setOutput({
            summary: `Generated ${mockKeywords.length} search keywords`,
            data: {
                keywords: mockKeywords,
                model: 'gpt-4-mock',
            },
        });
        step1.setReasoning(
            'Extracted key product attributes: material (stainless steel), capacity (32oz), feature (insulated). ' +
            'Generated keywords combining these attributes with category-relevant terms.'
        );
        step1.end();

        // ========================================
        // Step 2: Search Products (Mock API)
        // ========================================
        const step2 = trace.step('candidate_search', {
            type: 'api',
            input: {
                summary: `Search with ${mockKeywords.length} keywords`,
                data: {
                    keywords: mockKeywords,
                    limit: 50,
                },
            },
        });

        // Mock API call (instant for demo)

        step2.setOutput({
            summary: `Found ${mockCandidates.length} candidate products`,
            data: {
                totalResults: 2847,
                candidatesFetched: mockCandidates.length,
                candidates: mockCandidates.map((c) => ({
                    asin: c.asin,
                    title: c.title,
                    price: c.price,
                    rating: c.rating,
                    reviews: c.reviews,
                })),
            },
        });
        step2.setReasoning(
            `Fetched top ${mockCandidates.length} results by relevance from product search API. ` +
            'Total of 2,847 matches found in the catalog.'
        );
        step2.end();

        // ========================================
        // Step 3: Apply Filters
        // ========================================
        const minPrice = prospect.price * FILTER_CONFIG.priceMultiplierMin;
        const maxPrice = prospect.price * FILTER_CONFIG.priceMultiplierMax;

        const step3 = trace.filterStep('apply_filters', {
            input: {
                summary: `${mockCandidates.length} candidates to evaluate`,
                data: {
                    candidatesCount: mockCandidates.length,
                    referenceProduct: {
                        asin: prospect.asin,
                        title: prospect.title,
                        price: prospect.price,
                        rating: prospect.rating,
                        reviews: prospect.reviews,
                    },
                },
            },
            filters: [
                {
                    name: 'price_range',
                    rule: `0.5x - 2x of reference price`,
                    value: { min: minPrice, max: maxPrice },
                },
                {
                    name: 'min_rating',
                    rule: `Minimum ${FILTER_CONFIG.minRating}★ rating`,
                    value: FILTER_CONFIG.minRating,
                },
                {
                    name: 'min_reviews',
                    rule: `Minimum ${FILTER_CONFIG.minReviews} reviews`,
                    value: FILTER_CONFIG.minReviews,
                },
                {
                    name: 'same_category',
                    rule: 'Must match reference category',
                    value: prospect.category,
                },
            ],
        });

        const filterPassedCandidates: Product[] = [];

        // Evaluate each candidate
        for (const candidate of mockCandidates) {
            const { qualified, filterResults } = evaluateCandidate(candidate, prospect);

            step3.evaluate(candidate.asin, candidate.title, {
                qualified,
                filterResults,
                metadata: {
                    price: candidate.price,
                    rating: candidate.rating,
                    reviews: candidate.reviews,
                    category: candidate.category,
                },
            });

            if (qualified) {
                filterPassedCandidates.push(candidate);
            }
        }

        step3.setOutput({
            summary: `${filterPassedCandidates.length} passed, ${mockCandidates.length - filterPassedCandidates.length} failed`,
            data: {
                totalEvaluated: mockCandidates.length,
                passed: filterPassedCandidates.length,
                failed: mockCandidates.length - filterPassedCandidates.length,
            },
        });
        step3.setReasoning(
            `Applied 4 filters (price range, rating threshold, review count, category match) to narrow candidates from ${mockCandidates.length} to ${filterPassedCandidates.length}.`
        );
        step3.end();

        // ========================================
        // Step 4: LLM Relevance Evaluation
        // ========================================
        const step4 = trace.step('llm_relevance_evaluation', {
            type: 'llm',
            input: {
                summary: `${filterPassedCandidates.length} candidates for relevance check`,
                data: {
                    candidatesCount: filterPassedCandidates.length,
                    referenceProduct: {
                        asin: prospect.asin,
                        title: prospect.title,
                        category: prospect.category,
                    },
                    model: 'gpt-4-mock',
                },
            },
        });

        // Mock LLM evaluation (instant for demo)

        const llmPassedCandidates: Product[] = [];
        let falsePositivesRemoved = 0;

        for (const candidate of filterPassedCandidates) {
            const { isCompetitor, confidence, reason } = evaluateLLMRelevance(candidate, prospect);

            step4.evaluate(candidate.asin, candidate.title, {
                qualified: isCompetitor,
                score: confidence,
                filterResults: {
                    llm_relevance: {
                        passed: isCompetitor,
                        detail: reason,
                        value: confidence,
                        threshold: 0.7,
                    },
                },
                metadata: {
                    confidence,
                    reasoning: reason,
                },
            });

            if (isCompetitor) {
                llmPassedCandidates.push(candidate);
            } else {
                falsePositivesRemoved++;
            }
        }

        step4.setOutput({
            summary: `${llmPassedCandidates.length} confirmed, ${falsePositivesRemoved} false positives removed`,
            data: {
                totalEvaluated: filterPassedCandidates.length,
                confirmedCompetitors: llmPassedCandidates.length,
                falsePositivesRemoved,
            },
        });
        step4.setReasoning(
            `LLM analyzed ${filterPassedCandidates.length} filter-passed candidates for true competitor relevance. ` +
            `Identified and removed ${falsePositivesRemoved} false positives (accessories, replacement parts, non-competing items).`
        );
        step4.end();

        // ========================================
        // Step 5: Rank & Select
        // ========================================
        const step5 = trace.step('rank_and_select', {
            type: 'rank',
            input: {
                summary: `${llmPassedCandidates.length} candidates to rank`,
                data: {
                    candidatesCount: llmPassedCandidates.length,
                    referenceProduct: {
                        asin: prospect.asin,
                        title: prospect.title,
                        price: prospect.price,
                        rating: prospect.rating,
                        reviews: prospect.reviews,
                    },
                    rankingCriteria: {
                        primary: 'review_count (50%)',
                        secondary: 'rating (30%)',
                        tertiary: 'price_proximity (20%)',
                    },
                },
            },
        });

        // Mock ranking calculation (instant for demo)

        // Calculate scores and rank
        const rankedCandidates = llmPassedCandidates.map(candidate => {
            const { totalScore, breakdown } = calculateRankingScore(candidate, prospect);
            return { candidate, totalScore, breakdown };
        }).sort((a, b) => b.totalScore - a.totalScore);

        // Record evaluations with rankings
        rankedCandidates.forEach(({ candidate, totalScore, breakdown }, idx) => {
            step5.evaluate(candidate.asin, candidate.title, {
                qualified: idx === 0, // Only the winner is "qualified" in ranking
                score: totalScore,
                filterResults: {
                    review_score: {
                        passed: true,
                        detail: `Review count score: ${breakdown.reviewScore}`,
                        value: breakdown.reviewScore,
                    },
                    rating_score: {
                        passed: true,
                        detail: `Rating score: ${breakdown.ratingScore}`,
                        value: breakdown.ratingScore,
                    },
                    price_proximity: {
                        passed: true,
                        detail: `Price proximity score: ${breakdown.priceProximityScore}`,
                        value: breakdown.priceProximityScore,
                    },
                },
                metadata: {
                    rank: idx + 1,
                    totalScore,
                    price: candidate.price,
                    rating: candidate.rating,
                    reviews: candidate.reviews,
                },
            });
        });

        const winner = rankedCandidates[0]?.candidate || null;

        step5.setOutput({
            summary: winner ? `Selected: ${winner.title}` : 'No winner selected',
            data: {
                totalRanked: rankedCandidates.length,
                selectedCompetitor: winner
                    ? {
                        asin: winner.asin,
                        title: winner.title,
                        price: winner.price,
                        rating: winner.rating,
                        reviews: winner.reviews,
                    }
                    : null,
                topThree: rankedCandidates.slice(0, 3).map(({ candidate, totalScore }, idx) => ({
                    rank: idx + 1,
                    asin: candidate.asin,
                    title: candidate.title,
                    score: totalScore,
                })),
            },
        });
        step5.setReasoning(
            winner
                ? `Ranked ${rankedCandidates.length} candidates using weighted scoring (reviews 50%, rating 30%, price proximity 20%). ` +
                `Selected "${winner.title}" as best competitor with score ${rankedCandidates[0].totalScore} ` +
                `(${winner.reviews.toLocaleString()} reviews, ${winner.rating}★, $${winner.price}).`
                : 'No qualified competitors found after all evaluation steps.'
        );
        step5.end();

        // Complete the trace
        trace.end();

        // Save to storage
        const traceData = xray.saveTrace(trace);

        return { trace: traceData, winner };
    } catch (error) {
        trace.fail(error as Error);
        xray.saveTrace(trace);
        throw error;
    }
}

/**
 * Get filter configuration (for What-If analysis)
 */
export function getFilterConfig() {
    return { ...FILTER_CONFIG };
}

/**
 * Run pipeline with custom filter config (for What-If analysis)
 */
export async function runWithCustomFilters(
    customConfig: Partial<typeof FILTER_CONFIG>,
    prospect: Product = prospectProduct
): Promise<{ passCount: number; failCount: number; qualified: Product[] }> {
    const config = { ...FILTER_CONFIG, ...customConfig };
    const minPrice = prospect.price * config.priceMultiplierMin;
    const maxPrice = prospect.price * config.priceMultiplierMax;

    const qualified: Product[] = [];

    for (const candidate of mockCandidates) {
        const passesPrice = candidate.price >= minPrice && candidate.price <= maxPrice;
        const passesRating = candidate.rating >= config.minRating;
        const passesReviews = candidate.reviews >= config.minReviews;
        const passesCategory = candidate.category === prospect.category;

        if (passesPrice && passesRating && passesReviews && passesCategory) {
            qualified.push(candidate);
        }
    }

    return {
        passCount: qualified.length,
        failCount: mockCandidates.length - qualified.length,
        qualified,
    };
}
