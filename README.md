# wanliu-b2b-mcp-server

Zero-dependency Model Context Protocol (MCP) server built on Node.js >=18 native `fetch` and `readline` (`stdio` JSON-RPC 2.0). Exposes 5 production Apify Store actors from `mc-tang` for AI pricing benchmarks, SaaS competitor monitoring, tech launch lead sourcing, B2B domain enrichment, and review pain mining.

## Tools & Pricing

All tools execute synchronously via the Apify v2 Actor API (`run-sync-get-dataset-items`) with transparent pay-per-event pricing billed on your Apify account:

| Tool Name | Apify Actor | Use Case | Pay-Per-Event Pricing | Direct Link |
| --- | --- | --- | --- | --- |
| `get_llm_api_pricing_benchmark` | `mc-tang~llm-api-pricing-benchmark-api` | Live LLM token pricing, context windows, and monthly cost projections | `$2/1K results` | [apify.com/mc-tang/llm-api-pricing-benchmark-api](https://apify.com/mc-tang/llm-api-pricing-benchmark-api) |
| `monitor_saas_pricing_changelog` | `mc-tang~saas-pricing-changelog-monitor` | Track competitor pricing pages, changelogs, and GitHub releases | `$5/1K results` | [apify.com/mc-tang/saas-pricing-changelog-monitor](https://apify.com/mc-tang/saas-pricing-changelog-monitor) |
| `scan_tech_launch_b2b_leads` | `mc-tang~tech-launch-lead-radar` | Source early-stage B2B leads from Show HN and fast-growing GitHub repos | `$5/1K results` | [apify.com/mc-tang/tech-launch-lead-radar](https://apify.com/mc-tang/tech-launch-lead-radar) |
| `enrich_b2b_lead_email_techstack` | `mc-tang~b2b-lead-email-finder` | Extract public contact emails, social links, and site tech stack from domains | `$8/1K results` | [apify.com/mc-tang/b2b-lead-email-finder](https://apify.com/mc-tang/b2b-lead-email-finder) |
| `mine_ecommerce_saas_review_pains` | `mc-tang~ecommerce-review-pain-miner` | Turn raw reviews or public HN/GitHub/forum threads into ranked pain clusters and MVP briefs | `$5/1K results` | [apify.com/mc-tang/ecommerce-review-pain-miner](https://apify.com/mc-tang/ecommerce-review-pain-miner) |

## Quick Start

Requirements: Node.js `>=18` and an Apify API token from [console.apify.com/account/integrations](https://console.apify.com/account/integrations).

Run directly with `npx`:

```bash
APIFY_TOKEN=YOUR_APIFY_TOKEN npx -y wanliu-b2b-mcp-server
```

Or run from a local clone:

```bash
node index.mjs --self-test
APIFY_TOKEN=YOUR_APIFY_TOKEN node index.mjs
```

`--self-test` verifies `initialize`, `notifications/initialized`, `ping`, `tools/list`, and graceful missing-token handling offline without making any API requests.

## Client Configuration

Replace `YOUR_APIFY_TOKEN` with your Apify token from [console.apify.com/account/integrations](https://console.apify.com/account/integrations).

### Claude Desktop

Add to `claude_desktop_config.json` (`%APPDATA%\Claude\claude_desktop_config.json` on Windows, `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "wanliu-b2b": {
      "command": "npx",
      "args": ["-y", "wanliu-b2b-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Cursor

Add to `.cursor/mcp.json` in your project or `~/.cursor/mcp.json` globally:

```json
{
  "mcpServers": {
    "wanliu-b2b": {
      "command": "npx",
      "args": ["-y", "wanliu-b2b-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "wanliu-b2b": {
      "command": "npx",
      "args": ["-y", "wanliu-b2b-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Cline

Add to Cline's `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "wanliu-b2b": {
      "command": "npx",
      "args": ["-y", "wanliu-b2b-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      },
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

### Local Node Path Alternative

If running directly from source without `npx`:

```json
{
  "mcpServers": {
    "wanliu-b2b": {
      "command": "node",
      "args": ["/absolute/path/to/wanliu-b2b-mcp-server/index.mjs"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Compatible with n8n MCP Client nodes using the same stdio command (`npx -y wanliu-b2b-mcp-server`) and `APIFY_TOKEN` environment variable.

## Related Free Web Tools & Actor Pages

- Free LLM API Cost Calculator & Amazon/Shopify Compliance Checker: [ai.wanliuds.cn/tools/](https://ai.wanliuds.cn/tools/)
- [LLM API Pricing Benchmark API](https://apify.com/mc-tang/llm-api-pricing-benchmark-api)
- [SaaS Pricing & Changelog Monitor](https://apify.com/mc-tang/saas-pricing-changelog-monitor)
- [Tech Launch & GitHub Lead Radar](https://apify.com/mc-tang/tech-launch-lead-radar)
- [B2B Lead Email & Tech Stack Finder](https://apify.com/mc-tang/b2b-lead-email-finder)
- [E-commerce & SaaS Review Pain Miner](https://apify.com/mc-tang/ecommerce-review-pain-miner)

## License

MIT
