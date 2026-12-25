# Connect an AI assistant to Observes

Sandbox: fixed synthetic data for example.co.uk, never a real observation. A free sandbox test key, no account needed: https://observesdata.com/guides/domain-api/sandbox-quickstart. Live access is not available yet.

Set the key once in your shell: `export OBSERVES_KEY=obs_test_...`

| Assistant | How |
|---|---|
| Claude Code | `/plugin marketplace add K-9Nine/observes-clients`, then `/plugin install observes@observes`. By hand: `claude mcp add --transport http observes https://sandbox.observesdata.com/mcp --header "Authorization: Bearer $OBSERVES_KEY"` |
| Cursor | Copy `mcp.json` to `.cursor/mcp.json` in your project, or put this repository in `~/.cursor/plugins/local/` |
| Gemini CLI | `gemini extensions install https://github.com/K-9Nine/observes-clients` and give the key when asked |
| GitHub Copilot in VS Code | Copy `ai/vscode.mcp.json` to `.vscode/mcp.json`. VS Code asks for the key and stores it |
| GitHub Copilot cloud agent | Paste `ai/github-copilot-cloud-agent.json` into the repository's Copilot MCP configuration and add the secret `COPILOT_MCP_OBSERVES_KEY` to its Copilot environment |
| Microsoft Copilot Studio | Import `ai/copilot-studio.yaml` as a custom connector. The connection's key is the word `Bearer`, a space, then your key |
| Perplexity | Settings, Connectors, add a custom remote connector: `https://sandbox.observesdata.com/mcp`, Streamable HTTP, API key |
| ChatGPT and Claude on the web | These sign you in instead of taking a key. The sandbox doesn't offer that yet |

Then ask: *What name servers did Observes record for example.co.uk, and when did they change?*
