"use strict";
// The Observes node for n8n. Declarative: description.json is generated from the API's
// OpenAPI description and says, as data, which request each operation
// is. There is no execute method and no request code here; n8n sends the request with the credential it holds.
const description = require("./description.json");

class Observes {
  constructor() {
    this.description = description;
  }
}

module.exports = { Observes };
