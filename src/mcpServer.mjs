import { callPaidEndpoint, getCatalog } from "./client.mjs";

export const TOOLS = [
  {
    name: "novacraft_catalog",
    description:
      "Inspect live NovaCraft x402 API health, Vertex AI status, Base USDC payTo address, and priced endpoints (free).",
    inputSchema: {
      type: "object",
      properties: {
        baseUrl: { type: "string", description: "Optional custom NovaCraft x402 API base URL." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "novacraft_solidity_triage",
    description:
      "Run Solidity static + Vertex AI Gemini security triage ($0.05 Base USDC via x402; returns decoded x402 payment challenge if unpaid).",
    inputSchema: {
      type: "object",
      required: ["sourceCode"],
      properties: {
        contractName: { type: "string" },
        sourceCode: { type: "string", minLength: 10 },
        paymentSignature: { type: "string", description: "Optional x402 PAYMENT-SIGNATURE header value." },
        baseUrl: { type: "string" },
      },
    },
  },
  {
    name: "novacraft_token_risk_brief",
    description:
      "Fetch DEX liquidity, GoPlus honeypot/tax flags, and Gemini quantitative token risk brief ($0.02 Base USDC via x402).",
    inputSchema: {
      type: "object",
      required: ["address"],
      properties: {
        chain: { type: "string", default: "base" },
        address: { type: "string" },
        paymentSignature: { type: "string", description: "Optional x402 PAYMENT-SIGNATURE header value." },
        baseUrl: { type: "string" },
      },
    },
  },
  {
    name: "novacraft_video_storyboard",
    description:
      "Generate a 4-scene Google Flow (Veo 3.1) Web3 launch video storyboard + Flow Music prompt ($0.03 Base USDC via x402).",
    inputSchema: {
      type: "object",
      required: ["productName", "tagline"],
      properties: {
        productName: { type: "string" },
        tagline: { type: "string" },
        features: { type: "array", items: { type: "string" } },
        targetAudience: { type: "string" },
        durationSeconds: { type: "number" },
        platform: { type: "string" },
        paymentSignature: { type: "string", description: "Optional x402 PAYMENT-SIGNATURE header value." },
        baseUrl: { type: "string" },
      },
    },
  },
];

export async function executeTool(name, args = {}) {
  const cleanArgs = args && typeof args === "object" ? args : {};
  const { baseUrl, paymentSignature, ...body } = cleanArgs;

  if (name === "novacraft_catalog") {
    return getCatalog(baseUrl);
  }
  if (name === "novacraft_solidity_triage") {
    return callPaidEndpoint("/api/v1/solidity-triage", body, { baseUrl, paymentSignature });
  }
  if (name === "novacraft_token_risk_brief") {
    return callPaidEndpoint("/api/v1/token-risk-brief", body, { baseUrl, paymentSignature });
  }
  if (name === "novacraft_video_storyboard") {
    return callPaidEndpoint("/api/v1/video-storyboard", body, { baseUrl, paymentSignature });
  }
  throw new Error(`Unknown tool: ${name}`);
}

export function createJsonRpcHandler() {
  return async function handleMessage(msg) {
    if (!msg || typeof msg !== "object" || !msg.method) return null;
    const { id, method, params } = msg;

    // Notifications (no id) produce no JSON-RPC response
    if (id === undefined || id === null) {
      return null;
    }

    try {
      if (method === "initialize") {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: params?.protocolVersion || "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: { name: "novacraft-mcp", version: "1.0.0" },
          },
        };
      }
      if (method === "ping") {
        return { jsonrpc: "2.0", id, result: {} };
      }
      if (method === "tools/list") {
        return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
      }
      if (method === "tools/call") {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};
        const output = await executeTool(toolName, toolArgs);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
          },
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32000, message: err?.message || String(err) },
      };
    }
  };
}

export function startStdioServer(stdin = process.stdin, stdout = process.stdout) {
  const handle = createJsonRpcHandler();
  let buffer = Buffer.alloc(0);

  function writeReply(reply) {
    if (!reply) return;
    stdout.write(`${JSON.stringify(reply)}\n`);
  }

  async function processBuffer() {
    while (buffer.length > 0) {
      const asStr = buffer.toString("utf8");
      if (asStr.startsWith("Content-Length:")) {
        const sepIdx = buffer.indexOf("\r\n\r\n");
        if (sepIdx === -1) return;
        const headerText = buffer.subarray(0, sepIdx).toString("utf8");
        const m = headerText.match(/Content-Length:\s*(\d+)/i);
        if (!m) {
          buffer = Buffer.alloc(0);
          return;
        }
        const len = Number(m[1]);
        const bodyStart = sepIdx + 4;
        if (buffer.length < bodyStart + len) return;
        const bodyBuf = buffer.subarray(bodyStart, bodyStart + len);
        buffer = buffer.subarray(bodyStart + len);
        const msg = JSON.parse(bodyBuf.toString("utf8"));
        const reply = await handle(msg);
        if (reply) {
          const payload = Buffer.from(JSON.stringify(reply), "utf8");
          stdout.write(`Content-Length: ${payload.length}\r\n\r\n`);
          stdout.write(payload);
        }
      } else {
        const nlIdx = buffer.indexOf("\n");
        if (nlIdx === -1) return;
        const line = buffer.subarray(0, nlIdx).toString("utf8").trim();
        buffer = buffer.subarray(nlIdx + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        const reply = await handle(msg);
        writeReply(reply);
      }
    }
  }

  stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
    processBuffer().catch((err) => {
      process.stderr.write(`novacraft-mcp error: ${err?.stack || err}\n`);
    });
  });
}
