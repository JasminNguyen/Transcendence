export const HEARTBEAT_INTERVAL_MS = 30 * 1000; // 30 seconds
export const ONLINE_WINDOW_MS = 60 * 1000; // A user is considered online if they've been seen within the last minute.

/**
 * Returns whether a user should be treated as online based on recent activity.
 *
 * Heartbeats make this a "seen recently" signal, not a guaranteed active connection.
 */
export default function isUserOnline(lastSeenAt: Date | string | null): boolean {
  if (!lastSeenAt) {
    return false;
  }

  const timestamp =
    lastSeenAt instanceof Date ? lastSeenAt.getTime() : new Date(lastSeenAt).getTime(); // Convert to timestamp for easier comparison. Handles both Date objects and ISO strings.

  if (Number.isNaN(timestamp)) {
    // If the date is invalid, treat the user as offline.
    return false;
  }

  return Date.now() - timestamp < ONLINE_WINDOW_MS; // User is online if their last seen time is within the defined online window.
}
