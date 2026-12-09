// Extra words for the search index, so a search finds a post whichever name it uses for a thing:
// "k8s" finds Kubernetes posts, "postmortem" finds "incident review", "LLM" finds "large language
// model". Pagefind has no synonyms of its own, so every post gets the other names of whatever it
// mentions added to its indexed text (hidden on the page, never in results).
//
// Each group is one idea. If a post's text matches any term in a group, all of the group is added.
// Terms are matched as whole words, case-insensitively. Keep "loose" words (like "go" or "rust",
// which are everyday words too) out of the matching side by listing them only in `also`.

interface Group {
  terms: string[];
  /** Added when the group matches, but never used to match. */
  also?: string[];
}

const GROUPS: Group[] = [
  // Incidents and reliability
  {
    terms: [
      'postmortem',
      'post-mortem',
      'post mortem',
      'incident review',
      'incident report',
      'post-incident',
      'root cause analysis',
      'rca',
    ],
  },
  { terms: ['outage', 'downtime', 'service disruption', 'went down', 'degraded service', 'incident'] },
  { terms: ['sre', 'site reliability', 'site reliability engineering', 'reliability engineering'] },
  { terms: ['on-call', 'oncall', 'on call', 'pager', 'pagerduty', 'incident response'] },
  { terms: ['slo', 'slos', 'sla', 'slas', 'error budget', 'service level objective'] },
  { terms: ['chaos engineering', 'chaos monkey', 'fault injection', 'game day', 'gameday'] },
  { terms: ['failover', 'disaster recovery', 'high availability', 'multi-region', 'redundancy'] },
  { terms: ['rollback', 'roll back', 'revert', 'bad deploy', 'faulty deploy'] },
  { terms: ['config change', 'configuration change', 'misconfiguration', 'bad config', 'config push'] },
  { terms: ['cascading failure', 'thundering herd', 'retry storm', 'overload', 'load shedding', 'backpressure'] },
  { terms: ['rate limit', 'rate limiting', 'rate limiter', 'throttling'] },
  { terms: ['circuit breaker', 'circuit breakers', 'bulkhead'] },

  // AI and ML
  {
    terms: [
      'llm',
      'llms',
      'large language model',
      'large language models',
      'gpt',
      'chatgpt',
      'claude',
      'gemini',
      'foundation model',
    ],
  },
  { terms: ['ai agent', 'ai agents', 'agentic', 'coding agent', 'coding agents', 'autonomous agent'] },
  {
    terms: [
      'rag',
      'retrieval augmented generation',
      'retrieval-augmented generation',
      'vector search',
      'semantic search',
    ],
  },
  { terms: ['embedding', 'embeddings', 'vector database', 'vector db', 'vector store', 'pgvector'] },
  { terms: ['prompt engineering', 'prompts', 'prompting', 'system prompt'] },
  { terms: ['evals', 'eval', 'evaluation', 'llm evaluation', 'benchmarks'] },
  { terms: ['fine-tuning', 'fine tuning', 'finetuning', 'lora', 'distillation'] },
  { terms: ['inference', 'model serving', 'serving models', 'gpu inference', 'vllm'] },
  { terms: ['machine learning', 'ml', 'deep learning', 'neural network', 'neural networks'] },
  { terms: ['artificial intelligence', 'ai', 'genai', 'generative ai'] },
  {
    terms: [
      'recommendation',
      'recommendations',
      'recommender',
      'recommender system',
      'personalisation',
      'personalization',
      'ranking',
    ],
  },
  { terms: ['feature store', 'feature stores', 'feature engineering'] },
  { terms: ['mcp', 'model context protocol'] },
  { terms: ['transformer', 'transformers'], also: ['attention'] },
  { terms: ['gpu', 'gpus', 'cuda', 'nvidia', 'accelerator', 'tpu'] },
  { terms: ['copilot', 'code assistant', 'ai code review', 'code generation', 'codegen'] },

  // Data and databases
  { terms: ['postgres', 'postgresql', 'psql', 'pg'] },
  { terms: ['mysql', 'mariadb', 'innodb'] },
  { terms: ['database', 'databases', 'db', 'dbs', 'datastore', 'data store', 'rdbms'] },
  {
    terms: [
      'nosql',
      'key-value',
      'key value store',
      'document database',
      'dynamodb',
      'cassandra',
      'scylladb',
      'mongodb',
    ],
  },
  { terms: ['sharding', 'shard', 'shards', 'horizontal partitioning', 'partitioning', 'vitess', 'citus'] },
  { terms: ['replication', 'replica', 'replicas', 'read replica', 'leader election', 'failover'], also: ['primary'] },
  { terms: ['redis', 'memcached', 'valkey', 'cache', 'caching', 'cdn cache'] },
  {
    terms: [
      'kafka',
      'event streaming',
      'message queue',
      'message broker',
      'pub/sub',
      'pubsub',
      'rabbitmq',
      'kinesis',
      'sqs',
    ],
  },
  { terms: ['data pipeline', 'data pipelines', 'etl', 'elt', 'batch processing', 'airflow', 'dbt'] },
  { terms: ['stream processing', 'flink', 'spark streaming', 'real-time data'], also: ['streaming'] },
  {
    terms: ['data warehouse', 'snowflake', 'bigquery', 'redshift', 'lakehouse', 'data lake', 'iceberg', 'delta lake'],
    also: ['warehouse'],
  },
  {
    terms: ['sql', 'query planner', 'query optimisation', 'query optimization', 'indexes', 'indexing'],
    also: ['query', 'queries', 'index'],
  },
  { terms: ['schema migration', 'schema change', 'online schema change', 'ddl'] },
  { terms: ['transaction', 'transactions', 'acid', 'isolation level'], also: ['consistency'] },
  { terms: ['clickhouse', 'olap', 'analytics database', 'columnar'] },
  { terms: ['elasticsearch', 'opensearch', 'search index', 'full-text search', 'lucene', 'solr'] },

  // Infrastructure and cloud
  { terms: ['kubernetes', 'k8s', 'kubectl', 'eks', 'gke', 'aks'], also: ['kube'] },
  { terms: ['container', 'containers', 'docker', 'containerd', 'oci image'] },
  { terms: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'] },
  { terms: ['gcp', 'google cloud', 'google cloud platform'] },
  { terms: ['azure', 'microsoft azure'] },
  { terms: ['serverless', 'functions as a service', 'faas', 'cloud functions', 'edge functions'], also: ['workers'] },
  { terms: ['infrastructure as code', 'iac', 'terraform', 'pulumi', 'cloudformation'] },
  {
    terms: [
      'ci/cd',
      'cicd',
      'continuous integration',
      'continuous delivery',
      'continuous deployment',
      'deploy pipeline',
      'build pipeline',
    ],
  },
  {
    terms: ['deploy', 'deploys', 'deployment', 'deployments', 'rollout', 'canary', 'blue-green', 'blue green'],
    also: ['release', 'releases'],
  },
  { terms: ['feature flag', 'feature flags', 'feature toggle', 'feature toggles', 'launchdarkly'] },
  { terms: ['microservices', 'microservice', 'service-oriented', 'soa'] },
  { terms: ['monolith', 'monoliths', 'modular monolith'] },
  { terms: ['monorepo', 'monorepos', 'bazel', 'build system', 'build systems'] },
  { terms: ['platform engineering', 'internal developer platform', 'developer platform', 'idp', 'paved road'] },
  { terms: ['service mesh', 'istio', 'envoy', 'linkerd', 'sidecar'] },
  { terms: ['autoscaling', 'auto scaling', 'autoscaler', 'scale up', 'scale out', 'capacity planning'] },
  { terms: ['cloud cost', 'cloud costs', 'finops', 'cost savings'], also: ['cost', 'costs', 'spend'] },
  { terms: ['distributed systems', 'distributed system', 'consensus', 'raft', 'paxos'] },
  {
    terms: ['multi-tenant', 'multitenant', 'multi tenancy', 'tenant isolation', 'cell-based architecture'],
    also: ['cells'],
  },

  // Networking
  { terms: ['dns', 'domain name system', 'resolver', 'nameserver'] },
  { terms: ['bgp', 'border gateway protocol', 'route leak', 'routing'] },
  { terms: ['cdn', 'content delivery network', 'edge network'], also: ['edge', 'pop'] },
  { terms: ['load balancer', 'load balancing', 'load balancers', 'haproxy', 'nginx'], also: ['lb'] },
  { terms: ['tls', 'ssl', 'https', 'certificate', 'certificates', 'cert expiry'] },
  { terms: ['http/3', 'http3', 'quic', 'http/2', 'http2', 'tcp', 'udp'] },
  { terms: ['latency', 'round trip', 'round-trip', 'rtt', 'p99', 'p95', 'tail latency', 'response time'] },
  { terms: ['ddos', 'denial of service', 'botnet', 'bot traffic'] },

  // Security
  { terms: ['security', 'appsec', 'application security', 'infosec', 'cybersecurity'] },
  { terms: ['vulnerability', 'vulnerabilities', 'cve', 'exploit', 'zero-day', 'zero day'] },
  {
    terms: [
      'authentication',
      'auth',
      'login',
      'sso',
      'single sign-on',
      'oauth',
      'oidc',
      'saml',
      'passkeys',
      'mfa',
      '2fa',
    ],
  },
  { terms: ['authorization', 'authorisation', 'permissions', 'access control', 'rbac', 'abac'] },
  { terms: ['encryption', 'encrypt', 'cryptography', 'kms', 'key management'] },
  { terms: ['secrets', 'secret management', 'vault', 'credentials', 'api keys'] },
  { terms: ['supply chain', 'software supply chain', 'sbom'], also: ['dependency', 'dependencies'] },
  { terms: ['breach', 'data breach', 'security incident'], also: ['compromise', 'leak'] },
  { terms: ['zero trust', 'beyondcorp'] },
  { terms: ['pen testing', 'penetration testing', 'red team', 'bug bounty'] },
  { terms: ['privacy', 'gdpr', 'pii', 'personal data', 'compliance'] },

  // Observability and performance
  { terms: ['observability', 'o11y', 'monitoring', 'telemetry'] },
  { terms: ['tracing', 'distributed tracing', 'traces', 'opentelemetry', 'otel', 'spans'] },
  { terms: ['metrics', 'prometheus', 'grafana', 'dashboards', 'time series'] },
  { terms: ['logging', 'logs', 'log pipeline', 'structured logging'] },
  { terms: ['alerting', 'alerts', 'alert fatigue', 'paging'] },
  { terms: ['performance', 'perf', 'optimisation', 'optimization', 'optimise', 'optimize'], also: ['speed', 'faster'] },
  { terms: ['profiling', 'profiler', 'flame graph', 'flamegraph', 'ebpf'] },
  { terms: ['memory leak', 'memory usage', 'garbage collection', 'gc', 'oom', 'out of memory'] },
  { terms: ['throughput', 'qps', 'rps', 'requests per second', 'scalability', 'scaling', 'at scale'] },
  { terms: ['web performance', 'core web vitals', 'page speed', 'page load', 'lcp', 'inp', 'cls'] },

  // Languages and runtimes
  { terms: ['rust', 'rustlang', 'cargo'], also: ['rust language'] },
  { terms: ['golang', 'go language', 'goroutine', 'goroutines'], also: ['go'] },
  { terms: ['javascript', 'js', 'nodejs', 'node.js', 'deno'], also: ['node', 'bun'] },
  { terms: ['typescript', 'ts'] },
  { terms: ['python', 'django', 'flask', 'fastapi'] },
  { terms: ['java', 'jvm', 'kotlin'], also: ['spring', 'scala'] },
  { terms: ['c++', 'cpp', 'c plus plus'] },
  { terms: ['ruby', 'rails', 'ruby on rails'] },
  { terms: ['webassembly', 'wasm'] },
  { terms: ['elixir', 'erlang'], also: ['beam'] },
  { terms: ['graphql', 'grpc', 'rest api', 'protobuf'], also: ['api', 'apis'] },
  { terms: ['compiler', 'compilers', 'llvm', 'jit'] },
  { terms: ['linux', 'kernel', 'operating system'], also: ['os'] },

  // Frontend, mobile and design
  { terms: ['frontend', 'front-end', 'front end', 'web app', 'web apps', 'ui engineering', 'client-side'] },
  { terms: ['react', 'reactjs', 'react.js', 'next.js', 'nextjs', 'jsx'] },
  { terms: ['css', 'styling', 'tailwind', 'stylesheets'] },
  { terms: ['browser', 'browsers', 'chrome', 'safari', 'firefox'] },
  { terms: ['ios', 'iphone', 'swift', 'swiftui', 'xcode'] },
  { terms: ['android', 'kotlin', 'jetpack compose'] },
  { terms: ['mobile', 'mobile app', 'mobile apps', 'react native', 'flutter'] },
  { terms: ['app size', 'app startup', 'startup time', 'cold start', 'app performance'] },
  { terms: ['design system', 'design systems', 'component library', 'ui kit', 'design tokens'] },
  { terms: ['ux', 'user experience', 'usability', 'user research', 'ux research'] },
  { terms: ['user interface', 'interface design', 'visual design'], also: ['ui'] },
  { terms: ['accessibility', 'a11y', 'screen reader', 'screen readers', 'wcag', 'inclusive design'] },
  { terms: ['product design', 'product designer', 'designers', 'design team', 'design process'] },
  { terms: ['typography', 'fonts', 'typeface'] },
  { terms: ['prototype', 'prototyping', 'figma', 'wireframe', 'wireframes'] },

  // Testing and practice
  { terms: ['testing', 'tests', 'test suite', 'unit tests', 'integration tests', 'end-to-end tests', 'e2e'] },
  { terms: ['flaky tests', 'flaky test', 'flakiness', 'test flakiness'] },
  { terms: ['code review', 'code reviews', 'pull request', 'pull requests', 'pr review'] },
  { terms: ['tdd', 'test-driven development', 'test driven development'] },
  { terms: ['a/b testing', 'a/b test', 'ab testing', 'experimentation', 'experiments', 'split testing'] },
  { terms: ['technical debt', 'tech debt', 'legacy code', 'refactor', 'refactoring', 'rewrite'] },
  { terms: ['migration', 'migrations', 'migrate', 'migrating', 'moving off', 'replatforming'] },
  { terms: ['architecture', 'system design', 'software architecture', 'design doc', 'rfc'] },
  { terms: ['developer experience', 'devex', 'dx', 'developer productivity', 'engineering productivity'] },
  {
    terms: ['engineering culture', 'engineering management', 'engineering leadership', 'team structure', 'org design'],
  },
  { terms: ['hiring', 'interviews', 'interviewing', 'onboarding', 'career ladder', 'promotions'] },
  { terms: ['open source', 'open-source', 'oss', 'open sourced', 'open sourcing'] },

  // Fintech and commerce
  { terms: ['payments', 'payment', 'payment processing', 'card payments', 'checkout', 'acquiring'] },
  { terms: ['ledger', 'ledgers', 'double-entry', 'double entry', 'bookkeeping', 'reconciliation'] },
  { terms: ['fraud', 'fraud detection', 'anti-fraud', 'chargebacks', 'aml', 'kyc'], also: ['risk'] },
  { terms: ['banking', 'neobank', 'core banking', 'open banking'], also: ['bank'] },
  { terms: ['billing', 'invoicing', 'subscriptions', 'pricing engine'] },
  { terms: ['ecommerce', 'e-commerce', 'online shopping', 'online store', 'marketplace'], also: ['retail'] },
  { terms: ['food delivery', 'logistics', 'last mile', 'last-mile', 'dispatch', 'couriers'], also: ['delivery'] },
  { terms: ['search ranking', 'product search', 'catalogue', 'catalog', 'listings'] },
];

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const compiled = GROUPS.map((g) => ({
  re: new RegExp(`(^|[^\\p{L}\\p{N}])(${g.terms.map(escapeRegex).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'iu'),
  words: [...g.terms, ...(g.also ?? [])],
}));

/** The other names for everything `text` mentions, to add to its search index entry. */
export function searchKeywords(text: string): string[] {
  const out = new Set<string>();
  for (const g of compiled) if (g.re.test(text)) for (const w of g.words) out.add(w);
  return [...out];
}
