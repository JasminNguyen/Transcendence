import { NextResponse } from "next/server";
import { httpRequestDuration, httpRequestsTotal } from "@/lib/metrics";

type RouteHandler = (req: Request, context?: unknown) => Promise<NextResponse | Response>;

/**
 * Wraps an API route handler to automatically record HTTP request metrics.
 * Tracks request count and duration per method/route/status_code.
 */
export function withMetrics(route: string, handler: RouteHandler): RouteHandler {
  return async (req: Request, context?: unknown) => {
    const method = req.method;
    const end = httpRequestDuration.startTimer();

    const response = await handler(req, context);

    const statusCode = response.status.toString();
    end({ method, route, status_code: statusCode });
    httpRequestsTotal.inc({ method, route, status_code: statusCode });

    return response;
  };
}
