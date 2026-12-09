import { createPerNameRateLimiter, handleWorkshopFeedback, readWorkshopConfig } from '../src/lib/workshop-feedback.js';

const perInstanceLimiter = createPerNameRateLimiter();

export async function POST(request: Request): Promise<Response> {
    return handleWorkshopFeedback(request, {
        config: readWorkshopConfig(process.env),
        fetch,
        now: Date.now,
        limiter: perInstanceLimiter,
    });
}
