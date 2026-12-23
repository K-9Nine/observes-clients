# observes-client (JavaScript)

A client for the Observes domain intelligence API. It uses `fetch` only and has no dependencies. It runs on Node 18 or later, Deno, Bun and browsers.

**Sandbox by default.** The default address is `https://sandbox.observesdata.com`, which answers test keys only and serves fixed synthetic data for `example.co.uk`: nothing there is a real observation. Get a test key with no account from the sandbox quickstart (https://observesdata.com/guides/domain-api/sandbox-quickstart). The live API (`https://api.observesdata.com`) is not yet available.

```js
import { Client, ObservesError } from "observes-client";

const api = new Client("obs_test_...");   // a test key reads the fixed sandbox (example.co.uk) and is never charged
const facts = await api.domain("example.co.uk");
try {
  await api.exposure("example.co.uk", { advisory: "CVE-2026-90001" });
} catch (e) {
  if (e instanceof ObservesError) console.log(e.code);   // e.g. insufficient_scope
}
```

The client has one method per operation in the API's OpenAPI description, with the same names as the Python client (camelCase where Python uses snake_case):

| Method | Operation |
|---|---|
| `domain` | getDomain |
| `lookup` | lookupDomain |
| `history` | getDomainHistory |
| `changes` | getDomainChanges |
| `exposure` | getDomainExposure |
| `batch` | batchDomains |
| `usage` | getUsage |
| `exposureBatch` | batchDomainExposure |

**Errors and retries.** A refusal the API names is thrown as `ObservesError` with its `code`, `status` and `requestId`, and it is never retried. Only a rate limit, a 429 with a numeric `Retry-After`, is retried. It waits for the time the server names, up to `maxRetries` times (default 3). It never waits longer than `maxWait` seconds (default 60) at one time.

**Keys.** The key is held in a private field. It is sent only as a bearer token and never appears in an error, `String(client)` or `JSON.stringify(client)`. Do not put a live key in browser code that others can read.

**Scope.** The API is lookup-only. It answers about domains you name and has no listing or search. Exposure answers show potential exposure from version evidence, never a confirmed vulnerability.
