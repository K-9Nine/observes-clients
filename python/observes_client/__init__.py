"""A client for the Observes domain intelligence API, built on the Python standard library alone.

    from observes_client import Client, ObservesError
    api = Client("obs_test_...")              # a test key reads the fixed sandbox and is never charged
    api.domain("example.co.uk")

One method per operation in the API's OpenAPI description (the API's OpenAPI description); each
returns the decoded JSON answer. A refusal the API names (`insufficient_scope`, `invalid_domain`, ...) is raised as
`ObservesError` carrying its code, status, request id and body, and is never retried. Only a rate limit (429 with
Retry-After) is retried, after the time the server names, at most `max_retries` times and never past `max_wait`
seconds for one wait. The key is sent as a bearer token and is never put in an error, a log or a repr.

The API is lookup-only: it answers about domains you name, and has no listing or search."""

from __future__ import annotations

import json
import math
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable, Iterable

__version__ = "0.1.0"
__all__ = ["Client", "ObservesError", "DEFAULT_BASE_URL"]

DEFAULT_BASE_URL = "https://sandbox.observesdata.com"  # sandbox until the live API answers (openapi servers[0])
USER_AGENT = f"observes-client-python/{__version__}"

# operationId -> (method name, HTTP method, path template), as the API's OpenAPI description names them.
OPERATIONS = {
    "getDomain": ("domain", "GET", "/v1/domains/{domain}"),
    "lookupDomain": ("lookup", "POST", "/v1/domains/lookup"),
    "getDomainHistory": ("history", "GET", "/v1/domains/{domain}/history"),
    "getDomainChanges": ("changes", "GET", "/v1/domains/{domain}/changes"),
    "getDomainExposure": ("exposure", "GET", "/v1/domains/{domain}/exposure"),
    "batchDomains": ("batch", "POST", "/v1/domains/batch"),
    "getUsage": ("usage", "GET", "/v1/usage"),
    "batchDomainExposure": ("exposure_batch", "POST", "/v1/domains/exposure/batch"),
}
# operationId -> the query parameters it takes.
QUERY = {
    "getDomain": ("observed_until", "snapshot"),
    "getDomainHistory": ("field", "since", "until", "snapshot", "cursor"),
    "getDomainChanges": ("field", "since", "until", "snapshot", "cursor"),
    "getDomainExposure": ("advisory", "snapshot"),
}


class ObservesError(Exception):
    """A refusal or failure from the API. `code` is the API's error code (None when the answer was not JSON)."""

    def __init__(self, status: int, body: Any, retry_after: float | None = None):
        self.status = status
        self.body = body
        self.code = body.get("error") if isinstance(body, dict) else None
        self.request_id = body.get("request_id") if isinstance(body, dict) else None
        self.retry_after = retry_after
        super().__init__(f"HTTP {status}: {self.code or 'unexpected answer'}"
                         + (f" (request {self.request_id})" if self.request_id else ""))


def _retry_after(value: str | None) -> float | None:
    """Seconds to wait, or None when the header is absent or not a finite, non-negative number (then not retried)."""
    try:
        seconds = float(value) if value is not None else None
    except ValueError:
        return None
    return seconds if seconds is not None and math.isfinite(seconds) and seconds >= 0 else None


class Client:
    def __init__(self, key: str, *, base_url: str = DEFAULT_BASE_URL, timeout: float = 20.0, max_retries: int = 3,
                 max_wait: float = 60.0, sleep: Callable[[float], None] = time.sleep):
        if not key or not key.strip():
            raise ValueError("an API key is required")
        self._key = key.strip()
        self.base_url = base_url.rstrip("/")
        self.timeout, self.max_retries, self.max_wait, self._sleep = timeout, max_retries, max_wait, sleep

    def __repr__(self) -> str:
        return f"Client(base_url={self.base_url!r})"

    # -- operations -------------------------------------------------------------------------------------------------
    def domain(self, domain: str, *, observed_until: str | None = None, snapshot: str | None = None) -> dict:
        """The latest facts for a domain, or as they stood at `observed_until` / in `snapshot`."""
        return self._call("getDomain", domain=domain, query={"observed_until": observed_until, "snapshot": snapshot})

    def lookup(self, value: str) -> dict:
        """The latest facts for a domain given in any form (a URL, a host, a name)."""
        return self._call("lookupDomain", body={"domain": value})

    def history(self, domain: str, *, field: str | None = None, since: str | None = None, until: str | None = None,
                snapshot: str | None = None, cursor: str | None = None) -> dict:
        """One field's history for a domain."""
        return self._call("getDomainHistory", domain=domain, query={"field": field, "since": since, "until": until,
                                                                     "snapshot": snapshot, "cursor": cursor})

    def changes(self, domain: str, *, field: str | None = None, since: str | None = None, until: str | None = None,
                snapshot: str | None = None, cursor: str | None = None) -> dict:
        """Every change to a domain's served fields."""
        return self._call("getDomainChanges", domain=domain, query={"field": field, "since": since, "until": until,
                                                                     "snapshot": snapshot, "cursor": cursor})

    def exposure(self, domain: str, *, advisory: str, snapshot: str | None = None) -> dict:
        """Version evidence for a domain against one public advisory: potential exposure only, never a confirmed
        vulnerability. Needs a key granted exposure:read."""
        return self._call("getDomainExposure", domain=domain, query={"advisory": advisory, "snapshot": snapshot})

    def batch(self, domains: Iterable[str]) -> dict:
        """The latest facts for a list of your own domains, at one snapshot."""
        return self._call("batchDomains", body={"items": [{"domain": d} for d in domains]})

    def usage(self) -> dict:
        """Your plan, allowances and use this period."""
        return self._call("getUsage")

    def exposure_batch(self, advisory: str, domains: Iterable[str]) -> dict:
        """Version evidence for a list of your own domains against one public advisory (potential exposure only)."""
        return self._call("batchDomainExposure", body={"advisory": advisory,
                                                        "items": [{"domain": d} for d in domains]})

    # -- transport --------------------------------------------------------------------------------------------------
    def _call(self, operation: str, *, domain: str | None = None, query: dict | None = None, body: Any = None) -> dict:
        _name, method, path = OPERATIONS[operation]
        if domain is not None:
            path = path.replace("{domain}", urllib.parse.quote(domain, safe=""))
        params = {k: v for k, v in (query or {}).items() if v is not None}
        url = self.base_url + path + ("?" + urllib.parse.urlencode(params) if params else "")
        data = json.dumps(body).encode() if body is not None else None
        headers = {"Authorization": f"Bearer {self._key}", "Accept": "application/json", "User-Agent": USER_AGENT}
        if data is not None:
            headers["Content-Type"] = "application/json"
        attempt = 0
        while True:
            status, answer, retry_after = self._send(urllib.request.Request(url, data=data, method=method,
                                                                            headers=headers))
            if 200 <= status < 300:
                return answer
            limited = status == 429 and retry_after is not None
            if not limited or attempt >= self.max_retries or retry_after > self.max_wait:
                raise ObservesError(status, answer, retry_after)
            attempt += 1
            self._sleep(retry_after)

    def _send(self, request: urllib.request.Request) -> tuple[int, Any, float | None]:
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as resp:
                status, headers, raw = resp.status, resp.headers, resp.read()
        except urllib.error.HTTPError as e:
            status, headers, raw = e.code, e.headers, e.read()
        try:
            answer = json.loads(raw.decode("utf-8")) if raw else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            answer = None
        return status, answer, _retry_after(headers.get("Retry-After") if headers else None)
