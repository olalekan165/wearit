import "server-only";

/**
 * Structured server logs: one JSON line per event, so Vercel's log search can
 * filter by `event`. This is the one place to forward errors to a monitoring
 * service (e.g. Sentry) later.
 *
 * Never pass secrets, cookies, full request headers or customer contact
 * details; references and ids are fine.
 */
type Details = Record<string, string | number | boolean | null | undefined>;

function write(
  level: "error" | "warn",
  event: string,
  error: unknown,
  details: Details,
) {
  const line = JSON.stringify({
    level,
    event,
    message:
      error instanceof Error
        ? error.message
        : error === undefined
          ? undefined
          : String(error),
    ...details,
    time: new Date().toISOString(),
  });
  if (level === "error") console.error(line);
  else console.warn(line);
}

export function logError(
  event: string,
  error?: unknown,
  details: Details = {},
) {
  write("error", event, error, details);
}

export function logWarn(event: string, error?: unknown, details: Details = {}) {
  write("warn", event, error, details);
}
