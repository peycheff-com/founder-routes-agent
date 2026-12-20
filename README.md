# Founder Routes for agents

[Try the example](https://founders.peycheff.com/#example=uk-ai) · [Watch the decision](https://founders.peycheff.com/walkthrough) · [Read the skill](skills/founder-routes/SKILL.md)

> A UK pre-seed AI team met a potential lead. Where should they pitch? Which options change if that investor commits?

The [examples](examples.json) check the same company twice. The first call leaves the lead role unresolved. The second runs a hypothetical commitment. Compare the route IDs, read the conditions and give the founder a dated link to each issuer. Check the [method](https://founders.peycheff.com/method) before treating a link as a working form.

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

The check starts with the website, follows the [API catalog](https://founders.peycheff.com/.well-known/api-catalog), verifies the [server card](https://founders.peycheff.com/agents/mcp/server-card) and published skill bytes, then exercises all five tools. Use a current checkout when the skill changes.

## Check for changes

Save a public snapshot. On a later visit, compare it with the current [review index](https://founders.peycheff.com/agents/reviews.json).

```sh
node reviews.mjs > before.json
node reviews.mjs before.json
```

A changed revision means the record changed. A renewal can update the review window alone. Recheck a changed route with `find_routes` before relying on it. Remove unavailable entries. Honor `expires_at` even if a refresh fails. The [JSON Schema](reviews.schema.json) describes the index. Its ETag supports conditional requests.

The index tracks Peycheff’s published reviews. It cannot detect an issuer change that has yet to be reviewed.

[Website](https://founders.peycheff.com/agents) · [Privacy](https://founders.peycheff.com/privacy) · [Support](https://founders.peycheff.com/support)
