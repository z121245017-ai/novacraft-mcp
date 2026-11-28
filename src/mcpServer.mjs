import { callPaidEndpoint, getCatalog } from "./client.mjs";

export const SERVER_INSTRUCTIONS =
  "NovaCraft MCP gateway for Web3 security triage and launch media on Base Mainnet (eip155:8453). Call novacraft_catalog first (free, read-only) to inspect live API health, endpoint pricing, and x402 payment parameters. Paid tools (novacraft_solidity_triage, novacraft_token_risk_brief, novacraft_video_storyboard) settle per call in Base USDC via x402; calling them without paymentSignature safely returns the decoded HTTP 402 payment challenge without charging.";

export const TOOLS = [
  {
    name: "novacraft_catalog",
    description:
      "Fetch live NovaCraft x402 API health, Vertex AI status, Base USDC payTo recipient, and per-endpoint pricing. Read-only and free with no authentication required; call this first before invoking paid NovaCraft tools.",
    annotations: {
      title: "NovaCraft x402 Service Catalog",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      properties: {
        baseUrl: {
          type: "string",
          description:
            "Optional NovaCraft x402 API origin URL (HTTPS). Defaults to NOVACRAFT_API_URL or the hosted production Cloud Run gateway.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "novacraft_solidity_triage",
    description:
      "Audit Solidity smart contract source code with static pattern checks and Vertex AI Gemini security triage. Use for contract code review instead of novacraft_token_risk_brief (which inspects deployed token liquidity/honeypot telemetry). Costs $0.05 Base USDC via x402; omitting paymentSignature safely returns the HTTP 402 challenge.",
    annotations: {
      title: "Solidity Static & AI Security Triage",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["sourceCode"],
      properties: {
        contractName: {
          type: "string",
          description: "Optional Solidity contract identifier to focus the triage report (e.g., 'VaultRouter').",
        },
        sourceCode: {
          type: "string",
          minLength: 10,
          description: "Solidity source code string (minimum 10 characters, e.g., pragma solidity ^0.8.20 ...).",
        },
        paymentSignature: {
          type: "string",
          description:
            "Optional signed x402 PAYMENT-SIGNATURE header payload. Falls back to NOVACRAFT_X402_PAYMENT env var; if omitted, returns the 402 payment challenge.",
        },
        baseUrl: {
          type: "string",
          description: "Optional custom NovaCraft x402 API base URL.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "novacraft_token_risk_brief",
    description:
      "Analyze a deployed EVM token's DEX liquidity, GoPlus honeypot/tax flags, and Gemini quantitative risk brief. Use for live on-chain token due diligence instead of novacraft_solidity_triage (which audits raw Solidity source). Costs $0.02 Base USDC via x402; omitting paymentSignature safely returns the HTTP 402 challenge.",
    annotations: {
      title: "On-Chain Token Liquidity & Honeypot Risk Brief",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["address"],
      properties: {
        chain: {
          type: "string",
          default: "base",
          description: "Target EVM chain slug supported by DEX/GoPlus feeds (defaults to 'base').",
        },
        address: {
          type: "string",
          description: "0x-prefixed 40-hex EVM token contract address to evaluate.",
        },
        paymentSignature: {
          type: "string",
          description:
            "Optional signed x402 PAYMENT-SIGNATURE header payload. Falls back to NOVACRAFT_X402_PAYMENT env var; if omitted, returns the 402 payment challenge.",
        },
        baseUrl: {
          type: "string",
          description: "Optional custom NovaCraft x402 API base URL.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "novacraft_video_storyboard",
    description:
      "Generate a 4-scene Google Flow (Veo 3.1) Web3 product launch storyboard with camera/lighting prompts and a companion music prompt. Non-destructive content generation costing $0.03 Base USDC via x402; omitting paymentSignature safely returns the HTTP 402 challenge.",
    annotations: {
      title: "Veo 3.1 Launch Video Storyboard Generator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["productName", "tagline"],
      properties: {
        productName: {
          type: "string",
          description: "Product or protocol name featured in the storyboard.",
        },
        tagline: {
          type: "string",
          description: "One-line value proposition or launch hook.",
        },
        features: {
          type: "array",
          items: { type: "string" },
          description: "Optional list of key product features to highlight across the 4 scenes.",
        },
        targetAudience: {
          type: "string",
          description: "Optional audience persona (e.g., 'DeFi liquidity providers', 'smart contract developers').",
        },
        durationSeconds: {
          type: "number",
          description: "Optional target total video duration in seconds (e.g., 24 or 32).",
        },
        platform: {
          type: "string",
          description: "Optional target distribution channel (e.g., 'X', 'YouTube', 'Farcaster').",
        },
        paymentSignature: {
          type: "string",
          description:
            "Optional signed x402 PAYMENT-SIGNATURE header payload. Falls back to NOVACRAFT_X402_PAYMENT env var; if omitted, returns the 402 payment challenge.",
        },
        baseUrl: {
          type: "string",
          description: "Optional custom NovaCraft x402 API base URL.",
        },
      },
      additionalProperties: false,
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
            capabilities: { tools: {}, prompts: {}, resources: {} },
            serverInfo: { name: "novacraft-mcp", version: "1.0.0" },
            instructions: SERVER_INSTRUCTIONS,
          },
        };
      }
      if (method === "ping" || method === "logging/setLevel") {
        return { jsonrpc: "2.0", id, result: {} };
      }
      if (method === "tools/list") {
        return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
      }
      if (method === "prompts/list") {
        return { jsonrpc: "2.0", id, result: { prompts: [] } };
      }
      if (method === "resources/list") {
        return { jsonrpc: "2.0", id, result: { resources: [] } };
      }
      if (method === "resources/templates/list") {
        return { jsonrpc: "2.0", id, result: { resourceTemplates: [] } };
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
  let processing = false;

  function writeReply(reply) {
    if (!reply) return;
    stdout.write(`${JSON.stringify(reply)}\n`);
  }

  async function processBuffer() {
    if (processing) return;
    processing = true;
    try {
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
    } finally {
      processing = false;
    }
  }

  stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
    processBuffer().catch((err) => {
      process.stderr.write(`novacraft-mcp error: ${err?.stack || err}\n`);
    });
  });
}
