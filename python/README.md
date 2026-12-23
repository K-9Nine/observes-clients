# observes-client (Python)

A client for the Observes domain intelligence API, standard library only.

**Sandbox by default.** The default address is `https://sandbox.observesdata.com`, which answers test keys only and serves fixed synthetic data for `example.co.uk`: nothing there is a real observation. Get a test key with no account from the sandbox quickstart (https://observesdata.com/guides/domain-api/sandbox-quickstart). The live API (`https://api.observesdata.com`) is not yet available.

```python
from observes_client import Client, ObservesError

api = Client("obs_test_...")            # a test key reads the fixed sandbox (example.co.uk) and is never charged
facts = api.domain("example.co.uk")
try:
    api.exposure("example.co.uk", advisory="CVE-2026-90001")
except ObservesError as e:
    print(e.code)                       # e.g. insufficient_scope
```

The client has one method per operation in the API's OpenAPI description:

| Method | Operation |
|---|---|
| `domain` | getDomain |
| `lookup` | lookupDomain |
| `history` | getDomainHistory |
| `changes` | getDomainChanges |
| `exposure` | getDomainExposure |
| `batch` | batchDomains |
| `usage` | getUsage |
| `exposure_batch` | batchDomainExposure |

**Errors and retries.** A refusal the API names is raised as `ObservesError` with its `code`, and it is never retried. Only a rate limit, a 429 with `Retry-After`, is retried. It waits after the time the server names, up to `max_retries` times. It never waits longer than `max_wait` seconds at one time.

**Scope.** The API is lookup-only. It answers about domains you name and has no listing or search. Exposure answers show potential exposure from version evidence, never a confirmed vulnerability.
