# n8n-nodes-observes

An n8n node for the Observes domain intelligence API. A workflow names a domain; the node returns the dated facts Observes has recorded for it.

**Sandbox by default.** The default address is `https://sandbox.observesdata.com`, which answers test keys only and serves fixed synthetic data for `example.co.uk`: nothing there is a real observation. Get a test key with no account from the sandbox quickstart (https://observesdata.com/guides/domain-api/sandbox-quickstart). The live API (`https://api.observesdata.com`) is not yet available.

## Operations

One per operation in the API's OpenAPI description:

| Operation | What it reads |
|---|---|
| The latest facts for a domain | `GET /v1/domains/{domain}` |
| The latest facts for a domain given in any form | `POST /v1/domains/lookup` |
| One field's history for a domain | `GET /v1/domains/{domain}/history` |
| Every change to a domain's served fields | `GET /v1/domains/{domain}/changes` |
| Version evidence against one public advisory (potential exposure only) | `GET /v1/domains/{domain}/exposure` |
| The latest facts for many domains at one snapshot | `POST /v1/domains/batch` |
| Your plan, allowances and use this period | `GET /v1/usage` |
| Version evidence for a list of your own domains | `POST /v1/domains/exposure/batch` |

- **Lookup only.** The node answers about the domains you name. It has no listing or search.
- **Nothing is collected because you asked.** Answers come from what Observes has already recorded, each value with its observation date.
- **It costs what the API documents.** A test key reads the fixed sandbox (`example.co.uk`) and is never charged.

## Your key

Add an "Observes API" credential in n8n. The key is held by n8n's credential store and sent as a bearer token. No file in this package holds a key.

## How it is kept true

The node is declarative: `nodes/Observes/description.json` says, as data, which request each operation is, and the package has no request code of its own. That file is generated from the API's OpenAPI description.
