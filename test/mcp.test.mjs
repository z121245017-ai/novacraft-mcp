import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodePaymentRequiredHeader } from "../src/client.mjs";
import { TOOLS, createJsonRpcHandler } from "../src/mcpServer.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.resolve(__dirname, "..", "bin", "novacraft-mcp.mjs");

test("decodePaymentRequiredHeader decodes base64 x402 headers", () => {
  const rawObj = { x402Version: 2, accepts: [{ network: "eip155:8453", amount: "20000" }] };
  const b64 = Buffer.from(JSON.stringify(rawObj), "utf8").toString("base64");
  const parsed = decodePaymentRequiredHeader(b64);
  assert.equal(parsed.x402Version, 2);
  assert.equal(parsed.accepts[0].amount, "20000");
});

test("JSON-RPC handler initializes and lists all 4 NovaCraft tools", async () => {
  const handle = createJsonRpcHandler();
  const initRes = await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
  assert.equal(initRes.result.serverInfo.name, "novacraft-mcp");

  const listRes = await handle({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(listRes.result.tools.length, TOOLS.length);
  assert.deepEqual(
    listRes.result.tools.map((t) => t.name),
    [
      "novacraft_catalog",
      "novacraft_solidity_triage",
      "novacraft_token_risk_brief",
      "novacraft_video_storyboard",
    ]
  );
});

test("live stdio MCP process queries Cloud Run /health and /.well-known/x402.json + x402 402 challenge", async () => {
  const child = spawn(process.execPath, [BIN_PATH], { stdio: ["pipe", "pipe", "pipe"] });

  const responses = [];
  let buf = "";
  const waiters = new Map();

  child.stdout.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    let idx;
    while ((idx = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      responses.push(msg);
      const resolve = waiters.get(msg.id);
      if (resolve) resolve(msg);
    }
  });

  function rpc(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`RPC timeout id=${id} ${method}`)), 15000);
      waiters.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  try {
    const init = await rpc(1, "initialize", {});
    assert.equal(init.result.serverInfo.name, "novacraft-mcp");

    const cat = await rpc(2, "tools/call", { name: "novacraft_catalog", arguments: {} });
    const catJson = JSON.parse(cat.result.content[0].text);
    assert.equal(catJson.healthStatus, 200);
    assert.equal(catJson.health.geminiMode, "vertexai");
    assert.equal(catJson.health.network, "eip155:8453");
    assert.equal(catJson.health.payTo, "0x445F7447532d3e9300194E289C7C023A5f3CFc9E");

    const risk = await rpc(3, "tools/call", {
      name: "novacraft_token_risk_brief",
      arguments: { chain: "base", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    });
    const riskJson = JSON.parse(risk.result.content[0].text);
    assert.equal(riskJson.status, 402);
    assert.equal(riskJson.paymentRequired, true);
    assert.equal(riskJson.challenge.accepts[0].payTo, "0x445F7447532d3e9300194E289C7C023A5f3CFc9E");
  } finally {
    child.kill();
  }
});
