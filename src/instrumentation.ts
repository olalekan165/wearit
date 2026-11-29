import type { Instrumentation } from "next";

/**
 * Logs every server error Next.js captures (pages, route handlers, Server
 * Actions, proxy) as one JSON line. The path is logged without its query
 * string, and headers are never logged, so customer details and the admin
 * session cookie stay out of the logs.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : undefined;
  console.error(
    JSON.stringify({
      level: "error",
      event: "request_error",
      message: error instanceof Error ? error.message : String(error),
      digest,
      method: request.method,
      path: request.path.split("?")[0],
      routePath: context.routePath,
      routeType: context.routeType,
      time: new Date().toISOString(),
    }),
  );
};
