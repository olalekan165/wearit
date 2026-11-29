"use client";

/**
 * Last-resort error screen when the root layout itself fails. It replaces
 * the whole document, so it can't use the site's stylesheet or fonts; the
 * few styles it needs are inline. The server side is logged by
 * src/instrumentation.ts.
 */
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#f3f3f5",
          color: "#1e1c1c",
        }}
      >
        <title>Something went wrong</title>
        <main
          style={{
            maxWidth: 420,
            margin: 16,
            padding: 32,
            borderRadius: 24,
            background: "#fff",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: 24, fontWeight: 500, margin: "0 0 8px" }}>
            Something went wrong
          </h1>
          <p style={{ margin: "0 0 24px", color: "rgb(30 28 28 / 0.6)" }}>
            Sorry, the page couldn&rsquo;t load. Your cart is saved on this
            device. Please try again.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              height: 48,
              padding: "0 24px",
              border: 0,
              borderRadius: 999,
              background: "#ea4335",
              color: "#fff",
              fontSize: 16,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
