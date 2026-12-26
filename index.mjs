#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

const SERVER_NAME = 'wanliu-b2b-mcp-server';
const SERVER_VERSION = '1.0.0';
const PROTOCOL_VERSION = '2024-11-05';
const APIFY_TIMEOUT_MS = 120_000;
const APIFY_TOKEN_URL = 'https://console.apify.com/account/integrations';

/**
 * Tool definitions mapped 1:1 to production Apify Store actors under mc-tang.
 */
const TOOLS = [
  {
    name: 'get_llm_api_pricing_benchmark',
    actorId: 'mc-tang~llm-api-pricing-benchmark-api',
    pricing: '$2/1K results',
    description:
      'Benchmark live LLM API pricing, context windows, and estimated monthly token costs across OpenAI, Anthropic, Google, DeepSeek, Meta, xAI, and Qwen. Transparent pay-per-event pricing: $2/1K results on Apify Store.',
    inputSchema: {
      type: 'object',
      properties: {
        providers: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Optional list of provider slugs to filter (e.g. ["openai", "anthropic", "google", "deepseek", "meta-llama", "x-ai", "qwen"]). Empty returns all.',
        },
        minContextLength: {
          type: 'integer',
          minimum: 0,
          default: 32000,
          description: 'Filter out models with context length smaller than this token count.',
        },
        maxInputUsdPerMillion: {
          type: 'number',
          minimum: 0,
          default: 0,
          description: 'Optional maximum input USD price per 1M tokens (0 disables upper cap).',
        },
        monthlyInputMillions: {
          type: 'number',
          minimum: 0,
          default: 100,
          description: 'Monthly input volume in millions of tokens for cost estimation.',
        },
        monthlyOutputMillions: {
          type: 'number',
          minimum: 0,
          default: 15,
          description: 'Monthly output volume in millions of tokens for cost estimation.',
        },
        maxResults: {
          type: 'integer',
          minimum: 1,
          maximum: 500,
          default: 50,
          description: 'Maximum number of matched models to return, sorted cheapest first.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'monitor_saas_pricing_changelog',
    actorId: 'mc-tang~saas-pricing-changelog-monitor',
    pricing: '$5/1K results',
    description:
      'Monitor competitor SaaS pricing/changelog pages and public GitHub repositories for release tags, release notes, and star counts. Transparent pay-per-event pricing: $5/1K results on Apify Store.',
    inputSchema: {
      type: 'object',
      properties: {
        targetUrls: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of public SaaS pricing, changelog, or status URLs to monitor.',
        },
        githubRepos: {
          type: 'array',
          items: { type: 'string' },
          description:
            'List of public GitHub repositories in owner/repo format (e.g. "openai/openai-python") to fetch latest release tags, notes, and stars.',
        },
        maxTextChars: {
          type: 'integer',
          minimum: 500,
          maximum: 20000,
          default: 4000,
          description: 'Maximum number of cleaned body text characters extracted per URL.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'scan_tech_launch_b2b_leads',
    actorId: 'mc-tang~tech-launch-lead-radar',
    pricing: '$5/1K results',
    description:
      'Discover early-stage B2B and developer tool leads from recent Hacker News Show HN launches and newly created high-momentum GitHub repositories. Transparent pay-per-event pricing: $5/1K results on Apify Store.',
    inputSchema: {
      type: 'object',
      properties: {
        includeShowHn: {
          type: 'boolean',
          default: true,
          description: 'Include recent Hacker News Show HN product launches.',
        },
        showHnLimit: {
          type: 'integer',
          minimum: 1,
          maximum: 100,
          default: 25,
          description: 'Maximum number of Show HN launch posts to return.',
        },
        minHnScore: {
          type: 'integer',
          minimum: 0,
          default: 5,
          description: 'Minimum Show HN upvote threshold.',
        },
        includeGithub: {
          type: 'boolean',
          default: true,
          description: 'Include newly created GitHub repositories sorted by star count.',
        },
        githubTopicQuery: {
          type: 'string',
          default: 'ai OR agent OR mcp OR saas',
          description: 'Search query used to filter GitHub repositories by topic or keyword.',
        },
        githubLookbackDays: {
          type: 'integer',
          minimum: 1,
          maximum: 90,
          default: 14,
          description: 'Only include GitHub repositories created within the past N days.',
        },
        githubLimit: {
          type: 'integer',
          minimum: 1,
          maximum: 100,
          default: 25,
          description: 'Maximum number of trending new GitHub repositories to return.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'enrich_b2b_lead_email_techstack',
    actorId: 'mc-tang~b2b-lead-email-finder',
    pricing: '$8/1K results',
    description:
      'Enrich company domains or URLs with public contact emails, social profiles, and detected frontend/analytics/SaaS tech stack by scanning homepages and contact/about pages. Transparent pay-per-event pricing: $8/1K results on Apify Store.',
    inputSchema: {
      type: 'object',
      properties: {
        domains: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          description:
            'List of company domains or URLs to enrich (e.g. ["https://stripe.com", "apify.com"]).',
        },
        maxSubpagesPerDomain: {
          type: 'integer',
          minimum: 0,
          maximum: 4,
          default: 2,
          description: 'Number of internal contact/about/team subpages to scan per domain (0-4).',
        },
        timeoutSecs: {
          type: 'integer',
          minimum: 4,
          maximum: 30,
          default: 12,
          description: 'Per-page HTTP fetch timeout in seconds (4-30).',
        },
      },
      required: ['domains'],
      additionalProperties: false,
    },
  },
  {
    name: 'mine_ecommerce_saas_review_pains',
    actorId: 'mc-tang~ecommerce-review-pain-miner',
    pricing: '$5/1K results',
    description:
      'Extract ranked customer pain points, churn triggers, competitor 1-star vulnerabilities, and MVP opportunities from raw reviews or public HN/GitHub/review URLs. Transparent pay-per-event pricing: $5/1K results on Apify Store.',
    inputSchema: {
      type: 'object',
      properties: {
        reviews: {
          type: 'array',
          items: {
            type: ['string', 'object'],
          },
          description:
            'Array of raw review strings or structured objects ({ text/body/content, title, rating, author, date, source, product }).',
        },
        urls: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Optional public URLs to fetch without cookies or proxies (Hacker News threads, GitHub Issues, public review or forum pages).',
        },
        targetCategory: {
          type: 'string',
          default: 'B2B SaaS & E-commerce',
          description: 'Industry or niche context used to tailor MVP feature blueprints.',
        },
        brandName: {
          type: 'string',
          default: '',
          description: 'Competitor or product name being audited.',
        },
        minSeverity: {
          type: 'integer',
          minimum: 1,
          maximum: 10,
          default: 3,
          description: 'Only emit pain_item records with severityScore >= minSeverity (1-10).',
        },
        maxReviewsPerUrl: {
          type: 'integer',
          minimum: 1,
          maximum: 100,
          default: 20,
          description: 'Upper limit of review/comment blocks extracted per public URL (1-100).',
        },
        timeoutSecs: {
          type: 'integer',
          minimum: 4,
          maximum: 30,
          default: 12,
          description: 'Per-URL HTTP fetch timeout in seconds (4-30).',
        },
        includeExecutiveSummary: {
          type: 'boolean',
          default: true,
          description:
            'Include an aggregated executive_summary record with Top 5 pain clusters and MVP opportunities.',
        },
      },
      additionalProperties: false,
    },
  },
];

const TOOL_MAP = new Map(TOOLS.map((tool) => [tool.name, tool]));

function jsonRpcResult(id, result) {
  return {
    jsonrpc: '2.0',
    id,
    result,
  };
}

function jsonRpcError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) {
    err.data = data;
  }
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: err,
  };
}

function toolTextResult(text, isError = false) {
  return {
    content: [{ type: 'text', text }],
    ...(isError ? { isError: true } : {}),
  };
}

async function runApifyActor(actorId, input, token, fetchImpl = fetch) {
  const url = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), APIFY_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(input ?? {}),
      signal: controller.signal,
    });

    const rawText = await response.text();
    if (!response.ok) {
      const safeBody = rawText.replaceAll(token, '[REDACTED]').slice(0, 1000);
      return toolTextResult(
        `Apify Actor call failed (${response.status} ${response.statusText}) for ${actorId}: ${safeBody}`,
        true,
      );
    }

    try {
      const parsed = JSON.parse(rawText);
      return toolTextResult(JSON.stringify(parsed, null, 2), false);
    } catch {
      return toolTextResult(rawText, false);
    }
  } catch (error) {
    const reason =
      error?.name === 'AbortError'
        ? `Request timed out after ${APIFY_TIMEOUT_MS / 1000}s`
        : error?.message || String(error);
    const safeReason = reason.replaceAll(token, '[REDACTED]');
    return toolTextResult(`Apify Actor execution error for ${actorId}: ${safeReason}`, true);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Handle a single parsed JSON-RPC 2.0 message.
 * Returns null for notifications (messages without an id).
 */
export async function handleJsonRpcRequest(message, options = {}) {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return jsonRpcError(null, -32600, 'Invalid Request: expected JSON-RPC object');
  }

  const { jsonrpc, id, method, params } = message;
  const isNotification = id === undefined || id === null;

  if (jsonrpc !== '2.0' || typeof method !== 'string') {
    return isNotification ? null : jsonRpcError(id, -32600, 'Invalid Request');
  }

  if (method === 'notifications/initialized' || method.startsWith('notifications/')) {
    return null;
  }

  if (isNotification) {
    return null;
  }

  switch (method) {
    case 'initialize':
      return jsonRpcResult(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {
          tools: {},
        },
        serverInfo: {
          name: SERVER_NAME,
          version: SERVER_VERSION,
        },
      });

    case 'ping':
      return jsonRpcResult(id, {});

    case 'tools/list':
      return jsonRpcResult(id, {
        tools: TOOLS.map(({ name, description, inputSchema }) => ({
          name,
          description,
          inputSchema,
        })),
      });

    case 'tools/call': {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      const tool = TOOL_MAP.get(toolName);

      if (!tool) {
        return jsonRpcResult(
          id,
          toolTextResult(`Unknown tool "${String(toolName)}". Call tools/list to inspect available tools.`, true),
        );
      }

      const token = typeof env.APIFY_TOKEN === 'string' ? env.APIFY_TOKEN.trim() : '';
      if (!token) {
        return jsonRpcResult(
          id,
          toolTextResult(
            `Missing APIFY_TOKEN environment variable. Obtain your Apify API token at ${APIFY_TOKEN_URL} and configure APIFY_TOKEN in your MCP client before invoking "${tool.name}" (${tool.pricing}).`,
            true,
          ),
        );
      }

      const result = await runApifyActor(tool.actorId, toolArgs, token, fetchImpl);
      return jsonRpcResult(id, result);
    }

    default:
      return jsonRpcError(id, -32601, `Method not found: ${method}`);
  }
}

async function runSelfTest() {
  const assert = (condition, message) => {
    if (!condition) {
      throw new Error(`Self-test assertion failed: ${message}`);
    }
  };

  const initRes = await handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'self-test', version: '1.0.0' },
    },
  });
  assert(initRes?.result?.protocolVersion === PROTOCOL_VERSION, 'initialize protocolVersion mismatch');
  assert(initRes?.result?.serverInfo?.name === SERVER_NAME, 'initialize serverInfo.name mismatch');
  assert(initRes?.result?.capabilities?.tools, 'initialize capabilities.tools missing');

  const notifRes = await handleJsonRpcRequest({
    jsonrpc: '2.0',
    method: 'notifications/initialized',
  });
  assert(notifRes === null, 'notifications/initialized must not return a response');

  const pingRes = await handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 2,
    method: 'ping',
  });
  assert(
    pingRes?.result && typeof pingRes.result === 'object' && Object.keys(pingRes.result).length === 0,
    'ping must return empty object',
  );

  const listRes = await handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/list',
  });
  const listedTools = listRes?.result?.tools;
  assert(Array.isArray(listedTools) && listedTools.length === 5, 'tools/list must return 5 tools');

  const expectedNames = [
    'get_llm_api_pricing_benchmark',
    'monitor_saas_pricing_changelog',
    'scan_tech_launch_b2b_leads',
    'enrich_b2b_lead_email_techstack',
    'mine_ecommerce_saas_review_pains',
  ];
  for (const expectedName of expectedNames) {
    const found = listedTools.find((t) => t.name === expectedName);
    assert(found, `missing tool in tools/list: ${expectedName}`);
    assert(found.inputSchema?.type === 'object', `${expectedName} inputSchema.type must be "object"`);
  }

  const callNoTokenRes = await handleJsonRpcRequest(
    {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'get_llm_api_pricing_benchmark',
        arguments: { providers: ['openai'] },
      },
    },
    { env: {} },
  );
  assert(callNoTokenRes?.result?.isError === true, 'tools/call without token must return isError: true');
  const errText = callNoTokenRes?.result?.content?.[0]?.text || '';
  assert(
    errText.includes(APIFY_TOKEN_URL),
    'missing token error message must point to Apify integrations console',
  );

  process.stdout.write('SELF_TEST_OK: 5 tools verified\n');
}

function startStdioServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  // Process incoming lines sequentially so responses never interleave unexpectedly.
  let queue = Promise.resolve();

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }

    queue = queue
      .then(async () => {
        let parsed;
        try {
          parsed = JSON.parse(trimmed);
        } catch (err) {
          const errorPayload = jsonRpcError(null, -32700, 'Parse error', err?.message);
          process.stdout.write(`${JSON.stringify(errorPayload)}\n`);
          return;
        }

        const response = await handleJsonRpcRequest(parsed);
        if (response !== null) {
          process.stdout.write(`${JSON.stringify(response)}\n`);
        }
      })
      .catch((err) => {
        process.stderr.write(`[${SERVER_NAME}] Unhandled stdio error: ${err?.stack || err}\n`);
      });
  });

  rl.on('close', () => {
    queue.finally(() => process.exit(0));
  });
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return (
      pathToFileURL(realpathSync(process.argv[1])).href.toLowerCase() ===
      import.meta.url.toLowerCase()
    );
  } catch {
    return false;
  }
})();
if (isMain || process.argv.includes('--self-test')) {
  if (process.argv.includes('--self-test')) {
    runSelfTest()
      .then(() => process.exit(0))
      .catch((err) => {
        process.stderr.write(`${err?.stack || err}\n`);
        process.exit(1);
      });
  } else {
    startStdioServer();
  }
}
