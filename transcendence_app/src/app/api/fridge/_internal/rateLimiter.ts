const usageMap = new Map<string, { count: number; windowStart: number }>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_USES = 2;

// Returns true if the user has already reached the limit for their current window.
// windowStart is the timestamp (ms) of the user's FIRST request in the current window.
export function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const entry = usageMap.get(userId);

  if (!entry || now - entry.windowStart > WINDOW_MS) {
    usageMap.set(userId, { count: 0, windowStart: now });
    return false;
  }

  return entry.count >= MAX_USES;
}

export function recordSuccess(userId: string): void {
  const entry = usageMap.get(userId);
  if (entry) entry.count++;
}
