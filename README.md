# `novacraft-mcp` — Model Context Protocol Server & CLI for NovaCraft x402 API

[![z121245017-ai/novacraft-mcp MCP server](https://glama.ai/mcp/servers/z121245017-ai/novacraft-mcp/badges/score.svg)](https://glama.ai/mcp/servers/z121245017-ai/novacraft-mcp)

> - **Interactive Browser Sandbox (6 Tools, Zero Upload)**: **[https://z121245017-ai.github.io/try/](https://z121245017-ai.github.io/try/)** — Try `LockShield`, `JsonSafe`, `ZeroLock`, `SeedMask`, `QrVault`, and `PdfVault + PixelVault` locally in browser RAM (`connect-src 'none'`).
> - **Open-Core & `x402` `v1.2.0` Gateway**: Use this MIT `stdio` bridge or connect to our Streamable HTTP `/mcp` gateway (`7` paid Base/Celo `USDC` endpoints at `$0.02–$0.05`/call); teams needing unlimited local batch GUI exports can unlock the offline HTML Pro suite.
> - **Self-Serve Commercial Checkout**: Unlock single offline Pro studios (`$6.90–$9.90`) or the **8-in-1 Offline Developer Suite (`$29.00`)** via Base `USDC` / BSC `USDT` at **[https://z121245017-ai.github.io/try/](https://z121245017-ai.github.io/try/)**.

Zero-dependency stdio **MCP Server** and **CLI** giving Claude Desktop, Cursor, Antigravity, OpenClaw, and autonomous AI agents instant discovery and typed access to **NovaCraft x402 API (`v1.2.0`)** on **Base Mainnet (`eip155:8453`)** and **Celo Mainnet (`eip155:42220`)** powered by Google Cloud Run + Vertex AI Gemini:

- `novacraft_catalog` *(free)* — Live `/health` & `/.well-known/x402.json` endpoint catalog (7 paid `v1.2.0` routes including `sbom-license-audit`, `openapi-breaking-diff`, `ddl-lock-audit`, and `bigint-json-schema`)
- `novacraft_solidity_triage` *(\$0.05 USDC)* — Solidity static + Gemini security triage
- `novacraft_token_risk_brief` *(\$0.02 USDC)* — DEX liquidity + GoPlus honeypot/tax + Gemini risk brief
- `novacraft_video_storyboard` *(\$0.03 USDC)* — 4-scene Veo 3.1 / Google Flow launch storyboard + music prompt

> Companion repos & hosted remote MCP:
> - **Hosted Streamable HTTP `/mcp` Server**: `https://novacraft-x402-api-981337528602.us-central1.run.app/mcp` ([`z121245017-ai/novacraft-x402-api`](https://github.com/z121245017-ai/novacraft-x402-api)) — connect directly without running a local stdio process, or via [`paidmcp/directory#33`](https://github.com/paidmcp/directory/pull/33) (`paidmcp-client`)
> - Web3 Veo 3.1 Video Showcase: [`z121245017-ai/novacraft-motion`](https://z121245017-ai.github.io/novacraft-motion/)

## Hosted Streamable HTTP Option (No Local Process)

Prefer connecting directly to our live remote MCP server over Streamable HTTP instead of stdio? Point your HTTP-capable MCP client (or `paidmcp-client`) to:

```json
{
  "mcpServers": {
    "novacraft-web3-tools": {
      "url": "https://novacraft-x402-api-981337528602.us-central1.run.app/mcp"
    }
  }
}
```

See [`paidmcp/directory#33`](https://github.com/paidmcp/directory/pull/33) for managed wallet (`paidmcp-client`) setup and live tool pricing (`solidity_triage` `$0.05`, `token_risk_brief` `$0.02`, `video_storyboard` `$0.03`).

## Quick Start (Local Stdio / Zero Build Step)

```bash
# Run directly over stdio for MCP clients
npx -y github:z121245017-ai/novacraft-mcp

# Or inspect catalog / test live x402 challenge from terminal
npx -y github:z121245017-ai/novacraft-mcp --cli novacraft_catalog '{}'
```

## Docker

```bash
docker build -t novacraft-mcp .
docker run -i --rm novacraft-mcp
```

## MCP Client Configuration (Claude Desktop / Cursor / Antigravity)

```json
{
  "mcpServers": {
    "novacraft-x402": {
      "command": "npx",
      "args": ["-y", "github:z121245017-ai/novacraft-mcp"],
      "env": {
        "NOVACRAFT_API_URL": "https://novacraft-x402-api-981337528602.us-central1.run.app"
      }
    }
  }
}
```

Pass `NOVACRAFT_X402_PAYMENT` (or the `paymentSignature` tool argument) once signed via your x402 wallet/facilitator to settle Base USDC cleanly to `0x445F7447532d3e9300194E289C7C023A5f3CFc9E`.
