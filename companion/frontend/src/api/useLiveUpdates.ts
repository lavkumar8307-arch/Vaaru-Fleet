import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { API_URL, getToken } from "./../auth";
import { queryKeys } from "./queries";

const RETRY_MS = 3000;

// Which query keys each live event makes stale.
const EVENT_INVALIDATIONS: Record<string, ReadonlyArray<readonly unknown[]>> = {
  "vehicle.updated": [queryKeys.vehicles, queryKeys.me],
  "job.updated": [queryKeys.jobs, queryKeys.tracking, queryKeys.decision],
  "alert.created": [queryKeys.alerts],
  "message.created": [queryKeys.messages],
  "sim.tick": [queryKeys.simState, queryKeys.simSummary],
  "sim.state": [queryKeys.simState, queryKeys.simSummary],
};

/**
 * Keeps query data fresh by listening to the backend's server-sent event stream.
 * Connects when a token exists, reconnects when the token changes (login or logout),
 * retries after an error, and closes on unmount.
 */
export function useLiveUpdates(): void {
  const queryClient = useQueryClient();
  const token = getToken();

  useEffect(() => {
    if (!token) return;

    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const connect = () => {
      // API_URL already ends in /api, so the stream path is appended directly.
      source = new EventSource(
        `${API_URL}/stream?token=${encodeURIComponent(token)}`,
      );

      for (const [eventType, keys] of Object.entries(EVENT_INVALIDATIONS)) {
        source.addEventListener(eventType, () => {
          for (const key of keys) {
            queryClient.invalidateQueries({ queryKey: key });
          }
        });
      }

      source.onerror = () => {
        source?.close();
        source = null;
        if (!closed) {
          retryTimer = setTimeout(connect, RETRY_MS);
        }
      };
    };

    connect();

    return () => {
      closed = true;
      clearTimeout(retryTimer);
      source?.close();
    };
  }, [queryClient, token]);
}

