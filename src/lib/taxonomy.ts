export const KINDS = {
  postmortem: { label: 'Postmortem', description: 'A write-up of what went wrong, why, and what changed afterwards.' },
  incident: {
    label: 'Incident report',
    description: 'A shorter account of an outage or event, often written during or just after it.',
  },
  practice: { label: 'Practice', description: 'How a team works: processes, culture, tooling and habits.' },
  architecture: { label: 'Architecture', description: 'How a system is designed and why.' },
  migration: { label: 'Migration', description: 'Moving from one system, database or platform to another.' },
} as const;

export const DOMAINS = {
  ai: { label: 'AI', description: 'LLMs, AI products and the systems that serve them.' },
  ml: { label: 'ML', description: 'Machine learning platforms, training, features and models in production.' },
  fintech: { label: 'Fintech', description: 'Payments, banking, ledgers and money movement.' },
  commerce: {
    label: 'Commerce',
    description: 'Marketplaces, online shops, delivery and the catalogues, search and checkout behind them.',
  },
  'ops-sre': { label: 'Ops & SRE', description: 'Reliability, on-call, incident response and operations.' },
  cloud: { label: 'Cloud', description: 'Cloud providers and the platforms built on them.' },
  data: { label: 'Data', description: 'Data pipelines, storage, warehouses, streaming and analytics.' },
  databases: {
    label: 'Databases',
    description: 'Postgres, MySQL, key-value stores and the sharding, replication and queries behind them.',
  },
  security: { label: 'Security', description: 'Breaches, vulnerabilities and security engineering.' },
  networking: { label: 'Networking', description: 'DNS, BGP, CDNs, load balancing and the network.' },
  performance: {
    label: 'Performance',
    description: 'Latency, throughput, memory and making systems faster and cheaper.',
  },
  observability: {
    label: 'Observability',
    description: 'Metrics, logs, tracing, alerting and knowing what production is doing.',
  },
  testing: { label: 'Testing', description: 'Tests, CI, flaky tests, code review and shipping with confidence.' },
  infra: { label: 'Infra', description: 'Compute, deploys, configuration and internal platforms.' },
  design: { label: 'Design', description: 'Design systems, UX, accessibility and how product design teams work.' },
  frontend: { label: 'Frontend', description: 'Web clients, performance and UI engineering.' },
  mobile: { label: 'Mobile', description: 'iOS, Android and mobile infrastructure.' },
  search: {
    label: 'Search & recommendations',
    description: 'Search engines, ranking, retrieval, recommendations and personalisation.',
  },
  'developer-experience': {
    label: 'Developer experience',
    description: 'Developer productivity, internal tools, build systems, monorepos and IDEs.',
  },
  languages: {
    label: 'Languages & runtimes',
    description: 'Rust, Go, the JVM, Python, compilers, type systems and garbage collection.',
  },
} as const;

/** How the header's Topics menu groups topics: three columns, each with one or two headings. */
export const DOMAIN_GROUPS: { title: string; domains: Domain[] }[][] = [
  [
    { title: 'AI & data', domains: ['ai', 'ml', 'search', 'data', 'databases'] },
    { title: 'Industries', domains: ['fintech', 'commerce'] },
  ],
  [
    { title: 'Infrastructure', domains: ['infra', 'cloud', 'networking', 'performance', 'observability'] },
    { title: 'Building software', domains: ['developer-experience', 'languages'] },
  ],
  [
    { title: 'Reliability', domains: ['ops-sre', 'security', 'testing'] },
    { title: 'Product', domains: ['frontend', 'mobile', 'design'] },
  ],
];

export const DIFFICULTIES = {
  intro: { label: 'Intro', description: 'Readable without much background.' },
  intermediate: { label: 'Intermediate', description: 'Assumes working knowledge of the systems involved.' },
  'deep-dive': { label: 'Deep dive', description: 'Long and detailed; set aside some time.' },
} as const;

export const SEVERITIES = {
  minor: { label: 'Minor' },
  major: { label: 'Major' },
  critical: { label: 'Critical' },
} as const;

export const SEVERITY_STYLE = {
  critical: { pill: 'bg-incident-soft text-incident', dot: 'bg-incident' },
  major: { pill: 'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300', dot: 'bg-amber-500' },
  minor: { pill: 'bg-line/60 text-muted', dot: 'bg-muted' },
} as const;

export const LINK_STATUSES = ['ok', 'redirected', 'broken'] as const;

export type Kind = keyof typeof KINDS;
export type Domain = keyof typeof DOMAINS;
export type Difficulty = keyof typeof DIFFICULTIES;
export type Severity = keyof typeof SEVERITIES;
export type LinkStatus = (typeof LINK_STATUSES)[number];

const keys = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
export const KIND_KEYS = keys(KINDS);
export const DOMAIN_KEYS = keys(DOMAINS);
export const DIFFICULTY_KEYS = keys(DIFFICULTIES);
export const SEVERITY_KEYS = keys(SEVERITIES);

export const INCIDENT_KINDS: readonly Kind[] = ['postmortem', 'incident'];

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
