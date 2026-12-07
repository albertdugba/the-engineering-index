/**
 * Keyword rules that auto-tag feed posts with a kind and domains.
 * Deliberately simple and transparent: a post is tagged when its title or
 * summary matches a pattern. Curated entries are tagged by hand instead.
 */
import type { Domain, Kind } from '../src/lib/taxonomy.ts';

// Order matters: the first kind that matches wins.
const KIND_RULES: [Kind, RegExp][] = [
  ['postmortem', /\bpost-?mortem|post-incident|incident (review|report|analysis)|root cause|\brca\b|what went wrong|lessons from (an|the|our) (outage|incident)/i],
  ['incident', /\boutage|\bincident\b|service disruption|downtime|degraded (service|performance)/i],
  ['migration', /\bmigrat(e|ed|ing|ion)|moving (from|to|off)|switch(ed|ing)? (from|to)|replac(ed|ing) .{1,40} with|rewr(ote|iting) .{1,40} in\b/i],
  ['architecture', /\barchitecture|how we built|how we build|under the hood|inside (our|the)|design(ing|ed)? (a|our|the)|deep dive|at scale\b/i],
  ['practice', /\bhow we (work|run|do|handle|approach|manage|test|review)|on-?call|best practices|culture|lessons (learned|from)|playbook|guide to\b/i],
];

// \bAI\b is case-sensitive on purpose so it doesn't match words like "said".
const DOMAIN_RULES: [Domain, RegExp][] = [
  ['ai', /\bAI\b|\b(llms?|gpt|genai|generative|agents?|agentic|rag|embeddings?|prompts?|chatgpt|copilot|transformers?|foundation models?)\b/i],
  ['ml', /machine learning|\bml\b|\bmodel (training|serving)|\b(training|inference|recommendations?|recommender|ranking|feature stores?|neural|deep learning)\b/i],
  ['fintech', /\b(payments?|ledgers?|banking|banks?|fraud|money movement|checkout|billing|trading|financial|fintech|card (payments|issuing|networks?))\b/i],
  ['ops-sre', /\b(incidents?|outages?|on-?call|sre|reliability|observability|monitoring|alerting|post-?mortems?|slos?|resilien(ce|t)|chaos)\b/i],
  ['cloud', /\b(aws|gcp|azure|cloud|kubernetes|k8s|serverless|lambda|ec2|s3)\b/i],
  ['data', /\b(database|postgres(ql)?|mysql|kafka|data (pipeline|platform|warehouse|lake)|spark|cassandra|redis|storage|sql|sharding|replication|indexes?|queries)\b/i],
  ['security', /\b(security|vulnerabilit(y|ies)|cve|authentication|authorization|encryption|zero trust|attacks?|ddos|phishing|malware|exploit|secrets?)\b/i],
  ['networking', /\b(network(ing)?|dns|bgp|cdn|tcp|udp|quic|http\/?[23]|latency|load balanc(er|ing)|routing|ipv6|tls)\b/i],
  ['infra', /\b(infrastructure|deploy(s|ment|ments)?|ci\/cd|continuous (integration|delivery)|build (system|times?)|compute|containers?|platform engineering|monorepo|microservices?)\b/i],
  ['frontend', /\b(frontend|front-end|react|css|javascript|typescript|browsers?|web performance|webassembly|wasm)\b/i],
  ['mobile', /\b(ios|android|mobile|swift(ui)?|kotlin|react native)\b/i],
];

// Signals that a post is about engineering, used to filter general company blogs
// (product launches and business news mention "payments" or "AI" too, but rarely these).
const ENGINEERING =
  /\b(engineer(ing|s)?|how we|we built|we rebuilt|under the hood|architecture|infrastructure|at scale|scal(ed|ing)|latency|throughput|database|migrat(e|ed|ing|ion)|outage|incident|reliab(le|ility)|open[- ]sourc(e|ed|ing)|compiler|performance|kubernetes|distributed|testing|deploy(s|ed|ing|ment)?|observability|post-?mortem|rust|golang|python|typescript|benchmark|profiling|kernel|ebpf|protocol|cryptograph(y|ic)|algorithm|evals?|inference|training)\b/i;

// Business and marketing phrasing that rules a post out of a general blog's feed.
const NOT_ENGINEERING =
  /\b(named a leader|gartner|forrester|magic quadrant|partner(s|ship)? with|webinar|customer stor(y|ies)|case study|survey|trends (from|in|reshaping)|letter to|joint statement|funding|acquir(es|ed|ing)|acquisition|now available|generally available|pricing|event recap|conference|summit|award)\b/i;

export interface Classification {
  kind: Kind | null;
  domains: Domain[];
  /** True if the post looks like engineering writing; general blogs keep only these. */
  engineering: boolean;
}

/** Pass the title and a short excerpt, not the full article: long text matches everything. */
export function classify(title: string, summary: string, defaultDomains: Domain[] = []): Classification {
  const text = `${title}\n${summary}`;
  // Kind comes from the title only: summaries mention "incidents" or "migrations" in passing far too often.
  const kind = KIND_RULES.find(([, re]) => re.test(title))?.[0] ?? null;
  const keywordDomains = DOMAIN_RULES.filter(([, re]) => re.test(text)).map(([d]) => d);
  const domains = [...new Set([...defaultDomains, ...keywordDomains])].slice(0, 4);
  const engineering = (kind !== null || ENGINEERING.test(text)) && !NOT_ENGINEERING.test(title);
  return { kind, domains, engineering };
}
