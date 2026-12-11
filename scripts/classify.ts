import type { Domain, Kind } from '../src/lib/taxonomy.ts';

const KIND_RULES: [Kind, RegExp][] = [
  [
    'postmortem',
    /\bpost-?mortem|post-incident|incident (review|report|analysis)|root cause|\brca\b|what went wrong|lessons from (an|the|our) (outage|incident)/i,
  ],
  ['incident', /\boutage|\bincident\b|service disruption|downtime|degraded (service|performance)/i],
  [
    'migration',
    /\bmigrat(e|ed|ing|ion)|moving (from|to|off)|switch(ed|ing)? (from|to)|replac(ed|ing) .{1,40} with|rewr(ote|iting) .{1,40} in\b/i,
  ],
  [
    'architecture',
    /\barchitecture|how we built|how we build|under the hood|inside (our|the)|design(ing|ed)? (a|our|the)|deep dive|at scale\b/i,
  ],
  [
    'practice',
    /\bhow we (work|run|do|handle|approach|manage|test|review)|on-?call|best practices|culture|lessons (learned|from)|playbook|guide to\b/i,
  ],
];

const DOMAIN_RULES: [Domain, RegExp][] = [
  [
    'ai',
    /\bAI\b|\b(llms?|gpt|genai|generative|agents?|agentic|rag|embeddings?|prompts?|chatgpt|copilot|transformers?|foundation models?)\b/i,
  ],
  [
    'ml',
    /machine learning|\bml\b|\bmodel (training|serving)|\b(training|inference|recommendations?|recommender|ranking|feature stores?|neural|deep learning)\b/i,
  ],
  [
    'fintech',
    /\b(payments?|ledgers?|banking|banks?|fraud|money movement|checkout|billing|trading|financial|fintech|card (payments|issuing|networks?))\b/i,
  ],
  // Strong signals only: "marketplace", "retail" and "checkout" alone also mean app stores, retail banking and Checkout.com.
  [
    'commerce',
    /\b(e-?commerce|(agentic|social|quick|online) commerce|online (shops?|stores?|retail)|shopping|shoppers?|shopping carts?|retailers?|grocer(y|ies)|food delivery|delivery apps?|last[- ]mile|couriers?|dashers?|restaurants?|storefronts?|merchants?|sellers? (tools|platform|experience)|product (search|listings?|pages?|catalogu?es?|recommendations?)|(online|two-sided) marketplaces?|black friday|cyber monday)\b/i,
  ],
  ['ops-sre', /\b(incidents?|outages?|on-?call|sre|reliability|post-?mortems?|slos?|resilien(ce|t)|chaos)\b/i],
  ['cloud', /\b(aws|gcp|azure|cloud|kubernetes|k8s|serverless|lambda|ec2|s3)\b/i],
  [
    'data',
    /\b(kafka|data (pipelines?|platforms?|warehouses?|lakes?|lakehouses?|engineering|quality|contracts?)|spark|flink|airflow|dbt|etl|streaming data|stream processing|analytics|bigquery|snowflake|iceberg)\b/i,
  ],
  [
    'databases',
    /\b(databases?|postgres(ql)?|mysql|sqlite|dynamodb|cassandra|scylla(db)?|redis|valkey|mongodb|cockroachdb|vitess|tidb|spanner|clickhouse|sql|sharding|shards?|(database|data) replication|indexes|query planner|key-value stores?)\b/i,
  ],
  // "Faster" and "optimise" alone are too loose: everything ships faster.
  [
    'performance',
    /\b(performance|latency|p9[59]|throughput|memory (usage|leaks?|footprint)|cpu (usage|time)|(cpu|memory|continuous|performance) profiling|profilers?|benchmark(s|ing)?|cold starts?|\d+(\.\d+)?(x|%) faster)\b/i,
  ],
  [
    'observability',
    /\b(observability|monitoring|distributed tracing|tracing|opentelemetry|otel|alerting|telemetry|prometheus|grafana|logging|log (search|storage|pipelines?)|metrics (pipelines?|platforms?|storage|layer))\b/i,
  ],
  // Plain "testing" also means pen testing and A/B testing.
  [
    'testing',
    /\b((unit|integration|end-to-end|e2e|load|snapshot|regression|mutation|automated|ui|contract|visual|browser|flaky) (tests?|testing)|test(-driven development| suites?| coverage| automation| infrastructure| flakiness)|tdd|flaky|flakiness|code reviews?|continuous integration|qa|quality engineer(s|ing)?|fuzz(ing)?|property-based|playwright|cypress|selenium)\b/i,
  ],
  [
    'security',
    /\b(security|vulnerabilit(y|ies)|cve|authentication|authorization|encryption|zero trust|attacks?|ddos|phishing|malware|exploit|secrets?)\b/i,
  ],
  ['networking', /\b(network(ing)?|dns|bgp|cdn|tcp|udp|quic|http\/?[23]|load balanc(er|ing)|routing|ipv6|tls)\b/i],
  [
    'infra',
    /\b(infrastructure|deploy(s|ment|ments)?|ci\/cd|continuous delivery|build (system|times?)|compute|containers?|platform engineering|monorepo|microservices?)\b/i,
  ],
  // "Design" alone also means system design, so it needs a design-team word next to it. "Figma" and
  // "prototype" are left out: Figma's own engineering posts and AI "prototype to production" aren't design.
  [
    'design',
    /\b(design systems?|designers?|ux|user experience|ui design|product design|interaction design|visual design|motion design|design tokens|typography|accessibility|a11y|usability|user research|wireframes?|iconography)\b/i,
  ],
  ['frontend', /\b(frontend|front-end|react|css|javascript|typescript|browsers?|web performance|webassembly|wasm)\b/i],
  ['mobile', /\b(ios|android|mobile|swift(ui)?|kotlin|react native)\b/i],
];

// Matched against the title only: in excerpts these words are often an aside ("built in Rust", "works in your
// IDE"). They come last so that, past the cap of 4, a post keeps its older topics. Bare "search" and
// "recommendations" are left out ("searching for", "our recommendations"), RAG stays AI, AI coding agents stay
// AI, and Rust before "shop" is the game.
const TITLE_DOMAIN_RULES: [Domain, RegExp][] = [
  [
    'search',
    /\b(search (engines?|ranking|relevance|quality|infrastructure|index(es|ing)?|results|platform|backend|systems?|experience)|(semantic|vector|hybrid|full-text|keyword|product|site|enterprise|code|job|people|image|visual|conversational) search|(our|new|better|faster|improv(ed|ing)|rebuil(t|ding)|scaling) search\b|elasticsearch|opensearch|solr|lucene|vespa|information retrieval|retrieval (systems?|quality|models?)|re-?rank(ing|ers?)?|ranking (models?|systems?|signals?)|learning to rank|recommend(ation|er) (systems?|engines?|models?|algorithms?)|recommender|personali[sz](ation|ed (feeds?|recommendations|ranking))|candidate (generation|retrieval)|feed ranking|query understanding|autocomplete|typeahead|bm25|nearest neighbou?r)\b/i,
  ],
  [
    'developer-experience',
    /\b(developer (experience|productivity|tools?|tooling|portals?|velocity|workflows?|environments?|happiness|efficiency)|devex|devx|engineering (productivity|efficiency|velocity)|internal (tools?|tooling|developer platforms?)|build (systems?|tools?(?!-)|times?|caching|speed|performance)|bazel|buck2|gradle|monorepos?|codemods?|linters?|linting|ides?|vs ?code|intellij|language servers?|local development|dev(elopment)? environments?|remote development|codespaces|devcontainers?|merge queues?|ci (speed|times?)|backstage|golden paths?|inner ?loop)\b/i,
  ],
  [
    'languages',
    /\b(programming languages?|rust(?! shop)|golang|go (1\.\d+|generics|modules|runtime|services?|code(base)?)|(written|rewr(ote|itten|iting)) in (go|rust|c\+\+|java|kotlin|python|typescript|zig)|cpython|pypy|python (3\.\d+|performance|packaging|typing|codebase|monolith|services?)|java (\d+|virtual threads|services?|codebase)|jvm|jdk|graalvm|kotlin (multiplatform|compiler|coroutines)|swift (concurrency|compiler|6|language)|scala|clojure|elixir|erlang|haskell|ocaml|ruby (on rails|performance|\d)|yjit|zig|node\.?js|deno|webassembly|wasm|compil(er|ers|ation|ing)|interpreters?|garbage collect(ion|ors?)|gc pauses?|jit|type (systems?|checkers?|checking|inference)|static typing|mypy|pyright|memory safety|(language|java|python|node|wasm) runtimes?)\b|(^|[^\w])c\+\+/i,
  ],
];

// The filter for general company blogs (requireMatch in sources.yaml): keep a post only if its title
// reads as engineering, or its summary describes the team's own engineering work, and it isn't a
// launch, partnership, event or explainer. Checked on the title rather than the summary, because
// marketing summaries are full of words like "deploy", "inference" and "scaling".
const ENGINEERING =
  /\b(engineer(ing|s)?|how we|we built|we rebuilt|why we|we moved|we made|we cut|we reduced|we scaled|we replaced|we migrated|lessons|under the hood|behind the scenes|inside|deep dive|internals|architecture|infrastructure|at scale|scal(ed|ing)|latency|throughput|database|migrat(e|ed|ing|ion)|outage|incident|reliab(le|ility)|open[- ]sourc(e|ed|ing)|microservices?|resilien(ce|cy)|compiler|performance|kubernetes|distributed|testing|observability|post-?mortem|rust(?! shop)|golang|benchmark|profiling|kernel|ebpf|protocol|cryptograph(y|ic)|algorithm|evals?|rebuil(t|ding)|rewr(ote|iting|ite)|optimi[sz](ed|ing|ation)|debugg(ed|ing)|sharding|caching|indexing|quantization)\b/i;

const FIRST_HAND =
  /\b(how we|we built|we rebuilt|we moved|we replaced|we migrated|we scaled|we cut|we reduced|our (engineering|engineers|infrastructure|systems?|platform team|backend|data plane|architecture))\b/i;

const NOT_ENGINEERING =
  /\b(named a leader|gartner|forrester|magic quadrant|partner(s|ship|ing)?( with)?|alliance|collaborat(es|ion)|webinar|customer stor(y|ies)|case study|survey|trends (from|in|reshaping)|letter to|joint statement|funding|acquir(es|ed|ing)|acquisition|now available|generally available|is live|pricing|event recap|recap|conference|summit|awards?|honou?red|startup of the year|announc(e|es|ing)|introduc(es|ing)|launch(es|ed|ing)?|what'?s new|now supports|adds|expand(s|ing) (its|our)|footprint|guide to|beginner'?s guide|partner growth|q[1-4]'?\d{2}|hackathons?|newsletter|digest|round-?up|highlights|year in review|friday five|tech kids|next at chase connect|joins?|join us|hello from|new home|one click|deploys? on|what is an?|how to (choose|connect|use)|choosing an?|best practices for|small talk|interview with|how we hire|hiring|careers?|sale|merch)\b/i;

export interface Classification {
  kind: Kind | null;
  domains: Domain[];
  engineering: boolean;
}

export function classify(title: string, summary: string, defaultDomains: Domain[] = []): Classification {
  const text = `${title}\n${summary}`;
  const kind = KIND_RULES.find(([, re]) => re.test(title))?.[0] ?? null;
  // Title matches rank first, so the cap of 4 keeps what a post is mainly about rather than
  // whichever rules come earliest in DOMAIN_RULES.
  const keywordDomains = [
    ...DOMAIN_RULES.filter(([, re]) => re.test(title)),
    ...DOMAIN_RULES.filter(([, re]) => re.test(text)),
    ...TITLE_DOMAIN_RULES.filter(([, re]) => re.test(title)),
  ].map(([d]) => d);
  const domains = [...new Set([...defaultDomains, ...keywordDomains])].slice(0, 4);
  const engineering =
    (kind !== null || ENGINEERING.test(title) || FIRST_HAND.test(summary)) && !NOT_ENGINEERING.test(title);
  return { kind, domains, engineering };
}
