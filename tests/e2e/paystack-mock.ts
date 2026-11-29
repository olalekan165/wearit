/**
 * A stand-in for Paystack's API, for end-to-end tests. The app talks to it
 * because PAYSTACK_API_BASE points here. Checkout's "hosted payment page" is
 * skipped: the authorization URL is the shop's own callback, so the browser
 * comes straight back as if the shopper had paid.
 *
 * Shoppers whose email contains "+mismatch" are reported as paying 1 naira
 * less, to exercise the amount check.
 */
import { createServer } from "node:http";

const PORT = Number(process.env.PAYSTACK_MOCK_PORT ?? 4010);
const SECRET = process.env.PAYSTACK_SECRET_KEY ?? "sk_test_e2e";

const transactions = new Map<
  string,
  { amount: number; email: string; id: number }
>();
let nextId = 5000;

function send(
  res: import("node:http").ServerResponse,
  status: number,
  body: unknown,
) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  if (url.pathname === "/health") return send(res, 200, { ok: true });
  if (req.headers.authorization !== `Bearer ${SECRET}`)
    return send(res, 401, { status: false, message: "Invalid key" });

  if (req.method === "POST" && url.pathname === "/transaction/initialize") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as {
      email: string;
      amount: number;
      reference: string;
      callback_url: string;
    };
    transactions.set(body.reference, {
      amount: body.amount,
      email: body.email,
      id: nextId++,
    });
    return send(res, 200, {
      status: true,
      message: "Authorization URL created",
      data: {
        authorization_url: body.callback_url,
        access_code: "mock",
        reference: body.reference,
      },
    });
  }

  const verify = /^\/transaction\/verify\/(.+)$/.exec(url.pathname);
  if (req.method === "GET" && verify) {
    const reference = decodeURIComponent(verify[1]);
    const tx = transactions.get(reference);
    if (!tx)
      return send(res, 400, {
        status: false,
        message: "Transaction reference not found",
      });
    return send(res, 200, {
      status: true,
      message: "Verification successful",
      data: {
        id: tx.id,
        status: "success",
        reference,
        amount: tx.email.includes("+mismatch") ? tx.amount - 100 : tx.amount,
        currency: "NGN",
        paid_at: new Date().toISOString(),
      },
    });
  }

  send(res, 404, { status: false, message: "Not found" });
}).listen(PORT, () => console.log(`Paystack mock on :${PORT}`));
