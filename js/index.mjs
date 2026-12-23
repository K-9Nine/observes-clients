// A client for the Observes domain intelligence API: fetch only, no dependency (Node 18+, Deno, Bun, browsers).
//
//   import { Client, ObservesError } from "observes-client";
//   const api = new Client("obs_test_...");      // a test key reads the fixed sandbox and is never charged
//   await api.domain("example.co.uk");
//
// One method per operation in the API's OpenAPI description (the API's OpenAPI description), the
// same contract as the Python client; each resolves to the decoded JSON answer. A refusal the API names
// (`insufficient_scope`, `invalid_domain`, ...) is thrown as ObservesError carrying its code, status, request id and
// body, and is never retried. Only a rate limit (429 with a numeric Retry-After) is retried, after the time the
// server names, at most `maxRetries` times and never past `maxWait` seconds for one wait. The key is sent as a bearer
// token and is never put in an error, a log or a serialised client.
//
// The API is lookup-only: it answers about domains you name, and has no listing or search.

export const VERSION = "0.1.0";
export const DEFAULT_BASE_URL = "https://sandbox.observesdata.com";  // sandbox until the live API answers (openapi servers[0])
const USER_AGENT = `observes-client-js/${VERSION}`;

// operationId -> [method name, HTTP method, path template], as the API's OpenAPI description names them.
export const OPERATIONS = Object.freeze({
  getDomain: ["domain", "GET", "/v1/domains/{domain}"],
  lookupDomain: ["lookup", "POST", "/v1/domains/lookup"],
  getDomainHistory: ["history", "GET", "/v1/domains/{domain}/history"],
  getDomainChanges: ["changes", "GET", "/v1/domains/{domain}/changes"],
  getDomainExposure: ["exposure", "GET", "/v1/domains/{domain}/exposure"],
  batchDomains: ["batch", "POST", "/v1/domains/batch"],
  getUsage: ["usage", "GET", "/v1/usage"],
  batchDomainExposure: ["exposureBatch", "POST", "/v1/domains/exposure/batch"],
});

// operationId -> the query parameters it takes.
export const QUERY = Object.freeze({
  getDomain: ["observed_until", "snapshot"],
  getDomainHistory: ["field", "since", "until", "snapshot", "cursor"],
  getDomainChanges: ["field", "since", "until", "snapshot", "cursor"],
  getDomainExposure: ["advisory", "snapshot"],
});

export class ObservesError extends Error {
  // A refusal or failure from the API. `code` is the API's error code (null when the answer was not JSON).
  constructor(status, body, retryAfter = null) {
    const isObj = body !== null && typeof body === "object";
    const code = isObj && typeof body.error === "string" ? body.error : null;
    const requestId = isObj && typeof body.request_id === "string" ? body.request_id : null;
    super(`HTTP ${status}: ${code || "unexpected answer"}${requestId ? ` (request ${requestId})` : ""}`);
    this.name = "ObservesError";
    this.status = status;
    this.body = body;
    this.code = code;
    this.requestId = requestId;
    this.retryAfter = retryAfter;
  }
}

// Seconds to wait, or null when the header is absent or not a finite, non-negative number (then not retried).
function retryAfterSeconds(value) {
  if (value === null || value === undefined || !/^\s*\d+(\.\d+)?\s*$/.test(value)) return null;
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

const pause = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export class Client {
  #key;
  #sleep;

  constructor(key, { baseUrl = DEFAULT_BASE_URL, timeout = 20, maxRetries = 3, maxWait = 60, sleep = pause } = {}) {
    if (typeof key !== "string" || !key.trim()) throw new TypeError("an API key is required");
    this.#key = key.trim();
    this.#sleep = sleep;
    this.baseUrl = String(baseUrl).replace(/\/+$/, "");
    this.timeout = timeout;
    this.maxRetries = maxRetries;
    this.maxWait = maxWait;
  }

  toString() {
    return `Client(baseUrl=${this.baseUrl})`;
  }

  toJSON() {
    return { baseUrl: this.baseUrl };
  }

  // -- operations ---------------------------------------------------------------------------------------------------
  /** The latest facts for a domain, or as they stood at `observed_until` / in `snapshot`. */
  domain(domain, { observed_until, snapshot } = {}) {
    return this.#call("getDomain", { domain, query: { observed_until, snapshot } });
  }

  /** The latest facts for a domain given in any form (a URL, a host, a name). */
  lookup(value) {
    return this.#call("lookupDomain", { body: { domain: value } });
  }

  /** One field's history for a domain. */
  history(domain, { field, since, until, snapshot, cursor } = {}) {
    return this.#call("getDomainHistory", { domain, query: { field, since, until, snapshot, cursor } });
  }

  /** Every change to a domain's served fields. */
  changes(domain, { field, since, until, snapshot, cursor } = {}) {
    return this.#call("getDomainChanges", { domain, query: { field, since, until, snapshot, cursor } });
  }

  /** Version evidence for a domain against one public advisory: potential exposure only, never a confirmed
   *  vulnerability. Needs a key granted exposure:read. */
  exposure(domain, { advisory, snapshot } = {}) {
    return this.#call("getDomainExposure", { domain, query: { advisory, snapshot } });
  }

  /** The latest facts for a list of your own domains, at one snapshot. */
  batch(domains) {
    return this.#call("batchDomains", { body: { items: [...domains].map((d) => ({ domain: d })) } });
  }

  /** Your plan, allowances and use this period. */
  usage() {
    return this.#call("getUsage", {});
  }

  /** Version evidence for a list of your own domains against one public advisory (potential exposure only). */
  exposureBatch(advisory, domains) {
    return this.#call("batchDomainExposure", { body: { advisory, items: [...domains].map((d) => ({ domain: d })) } });
  }

  // -- transport ----------------------------------------------------------------------------------------------------
  async #call(operation, { domain, query, body }) {
    let [, method, path] = OPERATIONS[operation];
    if (domain !== undefined) path = path.replace("{domain}", encodeURIComponent(domain));
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== null) params.append(k, String(v));
    const qs = params.toString();
    const url = this.baseUrl + path + (qs ? `?${qs}` : "");
    const headers = { Authorization: `Bearer ${this.#key}`, Accept: "application/json", "User-Agent": USER_AGENT };
    const init = { method, headers };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    for (let attempt = 0; ; attempt++) {
      const { status, answer, retryAfter } = await this.#send(url, init);
      if (status >= 200 && status < 300) return answer;
      const limited = status === 429 && retryAfter !== null;
      if (!limited || attempt >= this.maxRetries || retryAfter > this.maxWait)
        throw new ObservesError(status, answer, retryAfter);
      await this.#sleep(retryAfter);
    }
  }

  async #send(url, init) {
    const resp = await fetch(url, { ...init, signal: AbortSignal.timeout(this.timeout * 1000) });
    const raw = await resp.text();
    let answer = null;
    try {
      answer = raw ? JSON.parse(raw) : null;
    } catch {
      answer = null;
    }
    return { status: resp.status, answer, retryAfter: retryAfterSeconds(resp.headers.get("Retry-After")) };
  }
}
