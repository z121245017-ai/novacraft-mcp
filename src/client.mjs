export const DEFAULT_API_URL = "https://novacraft-x402-api-981337528602.us-central1.run.app";

/**
 * Decodes base64 x402 PAYMENT-REQUIRED / X-PAYMENT-REQUIRED response header.
 */
export function decodePaymentRequiredHeader(rawHeader) {
  if (!rawHeader || typeof rawHeader !== "string") return null;
  const trimmed = rawHeader.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    try {
      const decoded = Buffer.from(trimmed, "base64").toString("utf8");
      return JSON.parse(decoded);
    } catch {
      return { raw: trimmed };
    }
  }
}

async function fetchJson(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { rawText: text };
    }
    return { status: res.status, headers: res.headers, json };
  } finally {
    clearTimeout(timer);
  }
}

export async function getHealth(baseUrl = process.env.NOVACRAFT_API_URL || DEFAULT_API_URL) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const { status, json } = await fetchJson(`${cleanBase}/health`, {
    headers: { Accept: "application/json" },
  });
  return { status, data: json };
}

export async function getCatalog(baseUrl = process.env.NOVACRAFT_API_URL || DEFAULT_API_URL) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const [health, wellKnown] = await Promise.all([
    fetchJson(`${cleanBase}/health`, { headers: { Accept: "application/json" } }),
    fetchJson(`${cleanBase}/.well-known/x402.json`, { headers: { Accept: "application/json" } }),
  ]);
  return {
    apiBaseUrl: cleanBase,
    healthStatus: health.status,
    health: health.json,
    x402Status: wellKnown.status,
    x402: wellKnown.json,
  };
}

export async function callPaidEndpoint(
  endpointPath,
  payload,
  {
    baseUrl = process.env.NOVACRAFT_API_URL || DEFAULT_API_URL,
    paymentSignature = process.env.NOVACRAFT_X402_PAYMENT || "",
  } = {}
) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (paymentSignature) {
    headers["PAYMENT-SIGNATURE"] = paymentSignature;
    headers["X-PAYMENT"] = paymentSignature;
  }

  const { status, headers: resHeaders, json } = await fetchJson(`${cleanBase}${endpointPath}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload || {}),
  });

  if (status === 402) {
    const rawReq =
      resHeaders.get("payment-required") ||
      resHeaders.get("x-payment-required") ||
      "";
    const challenge = decodePaymentRequiredHeader(rawReq) || json;
    return {
      ok: false,
      status: 402,
      paymentRequired: true,
      endpoint: `${cleanBase}${endpointPath}`,
      challenge,
      instructions:
        "Pay exact Base USDC challenge via an x402 client/facilitator and retry passing paymentSignature (PAYMENT-SIGNATURE header).",
    };
  }

  return {
    ok: status >= 200 && status < 300,
    status,
    paymentRequired: false,
    endpoint: `${cleanBase}${endpointPath}`,
    data: json,
  };
}
