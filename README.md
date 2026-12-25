# Observes API clients

Clients and examples for the [Observes domain intelligence API](https://observesdata.com/api).

**Sandbox only for now.** Every client defaults to `https://sandbox.observesdata.com`, which serves fixed synthetic
data for `example.co.uk`: nothing there is a real observation. Get a free test key with no account:
[sandbox quickstart](https://observesdata.com/guides/domain-api/sandbox-quickstart). Live access is not available yet; register interest at observesdata.com/api.

| Folder | Package |
|---|---|
| `python/` | `observes-client` on PyPI (standard library only) |
| `js/` | `observes-client` on npm (fetch only, no dependencies) |
| `n8n/` | `n8n-nodes-observes`, an n8n community node |
| `ai/` | connect Claude, Cursor, Gemini CLI, GitHub Copilot, Copilot Studio or Perplexity: [how](ai/README.md) |
| `skills/`, `mcp.json`, `gemini-extension.json`, `.cursor-plugin/`, `.claude-plugin/` | the same connection, where each assistant looks for it |
| `examples/` | example answers and a Postman collection |

This repository is built from Observes' own source; changes are made there. MIT licence.
