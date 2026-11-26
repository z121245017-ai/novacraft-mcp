#!/usr/bin/env node
import { TOOLS, executeTool, startStdioServer } from "../src/mcpServer.mjs";

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
  console.log(
    `novacraft-mcp — MCP Server & CLI for NovaCraft x402 API (Base USDC)\n\nUsage:\n  novacraft-mcp                       Start MCP stdio server\n  novacraft-mcp --list                List available MCP tools\n  novacraft-mcp --cli <tool> [json]   Invoke one tool directly and print JSON\n`
  );
  process.exit(0);
}

if (args.includes("--list")) {
  console.log(JSON.stringify(TOOLS, null, 2));
  process.exit(0);
}

const cliIdx = args.indexOf("--cli");
if (cliIdx !== -1) {
  const toolName = args[cliIdx + 1];
  const rawJson = args[cliIdx + 2] || "{}";
  if (!toolName) {
    console.error("Missing tool name after --cli");
    process.exit(1);
  }
  const parsed = JSON.parse(rawJson);
  executeTool(toolName, parsed)
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
    })
    .catch((err) => {
      console.error(err?.message || String(err));
      process.exit(1);
    });
} else {
  startStdioServer();
}
