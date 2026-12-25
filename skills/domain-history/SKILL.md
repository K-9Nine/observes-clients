---
name: domain-history
description: Answer questions about a UK domain's past or present DNS, name servers, mail provider, SPF, DMARC, certificates or website response with dated Observes records. Use for "who hosted", "when did it change", "what was it on this date" and due diligence, incident or impersonation questions about a named .uk domain.
---

# Dated answers about UK domains

Sandbox: fixed synthetic data for example.co.uk, never a real observation. Say so whenever you use an answer from it.

Pick the tool by the question:

| Question | Tool |
|---|---|
| What does this domain use now? What did Observes know on a date? | `get_domain`, with `observed_until` for a date |
| You have a URL, a subdomain or an email address | `lookup_domain` with the URL or host |
| What did one field hold before? When was a value first seen? | `get_domain_history` with `field`, such as `dns_ns` or `dns_mx` |
| What changed between two dates? | `get_domain_changes` with `since` and `until` |
| How much of the plan is left? | `get_usage` |

Rules for the answer:

1. Give the `observed_at` date with every fact. An observation is what was seen then, not what is true now.
2. Name the source with the answer's own `citation.text` and link `citation.url`.
3. `served: false` means Observes has nothing to give for that name. It never means the domain doesn't exist.
4. A change was seen between two observations. Give that interval, not an exact time of change.
5. Keep "not recorded", "not assessed" and an absent record apart.
6. Never infer who owns or runs a domain, and never call a domain safe or unsafe from these records.
7. The tools answer about domains you name. They can't search or list domains.
