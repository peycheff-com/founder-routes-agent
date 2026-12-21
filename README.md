# Founder Routes for agents

[Compare checks](https://founders.peycheff.com/#checks) · [Watch a decision](https://founders.peycheff.com/walkthrough) · [Read the skill](skills/founder-routes/SKILL.md)

> Our US pre-seed developer tools company is raising $900k. We have $175k left. Would a first check from Grand Ventures fit? What changes at seed?

[Try the stage change](https://founders.peycheff.com/#check=grand-ventures). Enter the amount still open. Compare the [fund’s published range](https://grandvcp.com/llms.txt) with that balance. A link to the check opens with blank answers.

The [tool calls](examples.json) cover both stages and a separate case with a committed lead. Keep `round_amount`, `remaining_amount` and a requested `check_amount` separate. When the [two-check comparison](https://founders.peycheff.com/#checks) is available, compare each investment separately. Never add them together or infer that either fund made an offer.

> We need $200k for operations. How much of each program’s package is cash?

[Compare HAX, YC and Antler UK](https://founders.peycheff.com/#check=hax-newark,yc-spring-2027,antler-uk-london). The last example passes an explicit `cash_need` and currency. Use `initial_cash` and the dated source for each program. Check fees, services, caps and payment timing. Leave later rounds out. A different currency must return `no_conversion`. Share `cash_check_url` to open a blank comparison.

## What if a lead commits?

[A UK team met a potential lead](https://founders.peycheff.com/#example=uk-ai). The first two calls change only the status of that lead. Compare route IDs and return a dated link to each issuer. Keep a proposed change separate from the founder’s facts. Check the [method](https://founders.peycheff.com/method) before treating a link as a working form.

## Connect

Use the public Streamable HTTP endpoint `https://founders.peycheff.com/agents/mcp`. It needs no account. An Agent Skills client can also use [the skill](skills/founder-routes/SKILL.md). The skill describes the workflow. The client must support remote MCP to call the tools.

| To do this | Use |
| --- | --- |
| Check a brief and test one change | `find_routes` |
| Find an investor or confirm a spelling | `search_networks` |
| Compare organizations and sources | `compare_networks` |
| Check a public portfolio mention | `trace_portfolio` |
| Prepare a question, offer or group setup | `prepare_introduction` |

These tools only read public information or produce drafts. They cannot read a private inbox, enroll someone, apply or send a message. Keep company narratives, names of individuals, contact details and credentials out of requests. A directory mention alone cannot establish co-investment. Directory results credit [VC List by John Rush](https://vclist.org/data/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Verify from a clean checkout

Run with Node.js 22 or later. No package install is required. The offline test uses fictional records. The live check calls only Founder Routes.

```sh
node --test changes.test.mjs
node check.mjs
```

The check follows the [API catalog](https://founders.peycheff.com/.well-known/api-catalog), verifies the [server card](https://founders.peycheff.com/agents/mcp/server-card) and skill bytes, then exercises all five tools. One extra request intentionally omits the fund IDs. The server must flag that comparison as an error even if HTTP succeeds. Use a current checkout when the skill changes.

## Check for changes

Save a public snapshot. On a later visit, compare it with the current [review index](https://founders.peycheff.com/agents/reviews.json).

```sh
node reviews.mjs > before.json
node reviews.mjs before.json
```

A changed revision means the record changed. A renewal can update the review window alone. Recheck a changed route with `find_routes` before relying on it. Remove unavailable entries. Honor `expires_at` even if a refresh fails. The [JSON Schema](reviews.schema.json) describes the index. Its ETag supports conditional requests.

The index tracks Peycheff’s published reviews. It cannot detect an issuer change that has yet to be reviewed.

[Website](https://founders.peycheff.com/agents) · [Privacy](https://founders.peycheff.com/privacy) · [Support](https://founders.peycheff.com/support)
