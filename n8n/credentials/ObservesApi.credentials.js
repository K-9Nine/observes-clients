"use strict";
// The Observes API credential for n8n: the key is held by n8n's own credential store and sent as a bearer token.
// A test key reads the fixed sandbox (example.co.uk) and is never charged.
class ObservesApi {
  constructor() {
    this.name = "observesApi";
    this.displayName = "Observes API";
    this.documentationUrl = "https://observesdata.com/guides/domain-api/sandbox-quickstart";
    this.properties = [
      { displayName: "API Key", name: "apiKey", type: "string", typeOptions: { password: true }, default: "" },
      { displayName: "Base URL", name: "baseUrl", type: "string", default: "https://sandbox.observesdata.com" },
    ];
    this.authenticate = {
      type: "generic",
      properties: { headers: { Authorization: "=Bearer {{$credentials.apiKey}}" } },
    };
    this.test = { request: { baseURL: "={{$credentials.baseUrl}}", url: "/v1/usage" } };
  }
}

module.exports = { ObservesApi };
