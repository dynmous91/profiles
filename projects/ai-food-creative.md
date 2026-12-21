# Local AI Meal Planning and Grocery Automation

**Repository:** [ai-food-creative](https://github.com/dynmous91/ai-food-creative.git)  
**Domain:** Backend, data engineering, applied AI, MLOps/DevOps  
**Status:** Local demonstration with real AI and synthetic recipes. Production acceptance on hold.

## Main points

### Business requirements and analysis

- **Problem:** users need actionable meal plans and accurate grocery quantities, not just a recipe list or chatbot.
- **Constraint:** local AI to reduce external service dependency; actual total operating-cost savings must be proven.
- **Scope:** 1/3/7-day plans, criteria, confirmation, calendar, grocery calculation and recipe synchronization.
- **Findings:** 1,405 official recipes; 44 of 195 ingredient/category combinations returned nothing. About 98% of 15,365 ingredient lines matched rules/mappings; ambiguous units and nutrition definitions need safeguards.

### Architecture and process

```mermaid
flowchart TB
  subgraph catalog[Catalog]
    I[Extract and validate] --> N[Line parser] --> X[Matcher] --> V[Reconcile<br/>and publish]
    X -.-> Q[Review queue] -.-> X
  end
  subgraph planner[Planner]
    EL[Eligibility] --> FI[Filter and count]
    SE[Plan checker]
    RQ[Conversation<br/>Rust, with LangGraph and local AI] --> FI
    FI --> AL[Alternatives]
    FI --> VR[Vector ranking] --> MC[Menu chooser<br/>local AI] --> SE
    SEM[Semantic catalog] --> FI
  end
  subgraph grocery[Grocery]
    SC[Scaler] --> CO[Combiner] --> LI[List and sharing]
  end
  ME[Planned meals]
  V --> EL
  V --> SC
  SE --> ME --> SC
```

*Original component diagram; the implemented technologies and local deployment are detailed below.*

- **Catalog:** read-only source/MySQL binlog → extract, validate, normalize, reconcile → versioned PostgreSQL catalog; CDC syncs changes.
- **Planning:** natural-language intent (Qwen 2B) → exact eligibility filters → E5 semantic ranking → AI menu selection → backend validation → confirmed transactional save.
- **Grocery:** scale by servings, combine compatible units; Qwen 4B suggests uncertain ingredient identities with guards and human review.
- **Example:** 200 g/2 servings and 150 g/3 servings, both scaled to four servings, total 600 g. Do not invent conversions between weight and pieces.
- **Failure:** invalid/slow AI triggers basic planning; insufficient recipes are disclosed rather than bypassing criteria.

### Knowledge and technology decisions

- **ETL/CDC:** validate source data and publish consistent versions; incremental updates avoid full copies.
- **RAG-style retrieval:** model sees relevant permitted recipes, not unrestricted generation; exact filtering protects criteria.
- **Quantization/local inference:** llama.cpp runs small GGUF Qwen models on Mac GPU; 2B interactive, 4B for ingredient suggestions.
- **Domain rules and transactions:** Rust owns authoritative decisions, arithmetic and database writes; Python/FastAPI/LangGraph handle constrained AI interactions.
- **MLOps/DevOps:** Prometheus/Grafana track model latency, tokens, fallback and ETL; native GPU model server runs outside application containers.

### Testing and results

| Metric | Target | Observed |
| --- | --- | --- |
| Reference QA | 36 gates | 36/36; later 35/36 |
| Synthetic ingredient parsing | Exact | 14,581/14,581 |
| Real 3-day plan p95 | ≤10 s | 6.56 s |
| Later chat p95 | ≤8 s | 8.5 s (fail) |
| Independent intent accuracy | ≥90% | 39/50 = 78% (fail) |

**Conclusion:** hybrid deterministic/AI workflow works with synthetic data; independent quality and latency remain below targets. Production is on hold; cost comparison and real catalog validation are required.

---

## Technical reference

Detailed requirements, concepts, selection rationales, evidence and additional diagrams for deeper study.

## 1. Requirements and analysis

- Create one-, three- and seven-day plans based on preferences, ingredients, available time and serving sizes; edit, confirm and save them.
- Generate accurate grocery lists, preserve ambiguous quantities, trace ingredients to recipes and support sharing.
- Maintain the official catalog, monitor operational quality and run local AI to evaluate reduction in recurring external AI costs.
- Catalog analysis found 1,405 recipes; of 195 ingredient/category combinations, only 25 could fill a seven-day plan and 44 matched none. Rules/mappings identified ~98% of 15,365 ingredient lines. Incompatible units and unclear nutrition definitions prevent unsupported calculations.

## 2. Architecture and end-to-end workflow

The source design diagrams show the catalog pipeline, planning components and interactions.

1. **Ingest:** read exports or a read-only MySQL source, validate and clean recipe data, reconcile counts, publish a versioned PostgreSQL catalog. CDC captures meaningful source changes; rollback preserves reproducibility.
2. **Understand:** Python AI service calls local Qwen3.5-2B via llama.cpp and returns a structured intent; distinguish strict criteria from wishes.
3. **Retrieve and select:** Rust filters eligible official recipes; multilingual E5 embeddings rank relevant candidates. Model chooses only from permitted candidates.
4. **Validate and save:** typed contracts and backend rules check the proposal. If AI fails or times out, use basic planning; confirmed saves recheck date-level limits transactionally.
5. **Calculate groceries:** scale amounts by servings, combine compatible units, preserve uncertain entries. Local 4B model suggests ingredient identities with automatic guards and human review.
6. **Operate:** track catalog freshness, task latency, token usage, outcomes and logs. Local containers run application/pipeline/AI gateway; model servers stay on Mac for GPU access.

**Illustrative example:** two recipes contain 200 g chicken/2 servings and 150 g/3 servings. For four servings of each, required quantities are 400 g + 200 g = 600 g. Pieces cannot be silently converted into grams. If only four recipes match a nine-meal plan, show the shortage and alternatives.

## 3. Engineering across domains

| Domain | Design and rationale |
| --- | --- |
| Backend | Rust API owns rules, transactions, calendar and shopping persistence. AI cannot write database state directly; service validates schema and allowed IDs. |
| Data engineering | Read-only extraction, validation, ingredient normalization, versioned publication, CDC, row accounting, semantic catalog and embeddings. |
| Applied AI | Local 2B model handles chat/menu, 4B handles ingredient suggestions. Retrieval and exact filters constrain generation. Typed responses, evaluation, human review and fallback guard correctness. |
| Security and privacy | Only local/private model endpoints; no user messages in logs; test users are not production authentication. Deployment egress isolation still needs validation. |
| DevOps/MLOps | Docker Compose, native llama.cpp model servers, service and LLM dashboards, token/error/latency tracking, Prometheus, Loki, model probes, deployment and verified local backup. |

## 4. Testing and results

Reference QA on Apple M4/16 GB, synthetic data, 20 users (5 chat); p95 is the time within which 95% of operations complete.

| Test / metric | Target | Observed | Verdict |
| --- | --- | --- | --- |
| Reference QA (21 Dec 07:03) | 36 gates | **36/36** | Pass, includes real-model gates |
| After logging (08:15) | 36 gates | **35/36** | Chat latency failed |
| Synthetic ingredient parsing | Exact matches | 14,581/14,581 | Pass on fixture |
| Three-day plan p95 | ≤10 s | 6.56 s | Reference pass; often fallback |
| Chat p95 | ≤8 s | 5.323 s reference; 8.5 s later | Regression fail |
| Grocery list p95 (21 recipes) | ≤1 s | 155 ms | Reference pass |
| Independent message quality | ≥90% | **39/50 (78%)** | Fail |
| Ingredient guard fixture | ≥80%, no wrong names | 24/24 | Reused development cases, not independent |
| Chat-based plan tokens | ≤1,500 | ~2,170 | Fail |

The reference run recorded 314 passing native executions (not unique test cases). Short bursts do not prove endurance or full AI throughput. A later busy-host run failed chat latency. The database and UI workflows work on synthetic data; total local-AI cost savings, independent ingredient accuracy and production readiness have not been established.

## 5. Engineering trade-offs and open questions

- **Why local AI rather than a cloud API?** It satisfies the business constraint and removes external per-call charges, but hardware, quality and maintenance costs need comparison.
- **Why deterministic rules?** Arithmetic, eligibility, data integrity and confirmation require correctness and reproducibility, not probabilistic output.
- **How improve AI quality?** Independent labelled evaluation, error analysis, better intent gating and latency testing under controlled workloads.

## 6. Concepts, technologies and tools applied

Definitions explain the underlying engineering knowledge. Selection rationales specify the requirement/workload, mechanism, trade-off and observed evidence where available. Measured results describe the complete tested implementation; they do not establish that one technology alone caused the result. Untested alternatives are not presented as inferior.

### Concepts and knowledge

| Concept | Meaning / intuition | How it is applied |
| --- | --- | --- |
| Domain modeling and deterministic business rules | Domain modeling describes business entities, actions and invariants explicitly. Deterministic rules produce the same output from the same input rather than depending on probabilistic generation. | Meal eligibility, servings, date limits and ingredient arithmetic remain authoritative backend rules. |
| Transactions and concurrency control | A transaction groups operations into an atomic change. Concurrency control coordinates simultaneous requests so that independently valid actions cannot collectively violate a shared invariant. | Confirmed meal saves recheck availability and date limits in the database, avoiding conflicting changes. |
| ETL, data quality and CDC | ETL means extract, transform and load data into a usable destination. Data quality checks validate completeness and correctness. CDC (change data capture) consumes changes rather than repeatedly copying the entire source. | Read-only extraction, parsing, normalization, reconciliation, versioned publication and change-log processing keep the catalog synchronized. |
| Information retrieval and semantic search | Information retrieval finds relevant records from a collection. Semantic search represents text as vectors so meaning can match even when the exact keywords differ. | Embeddings rank relevant official recipes after hard criteria are applied. |
| Retrieval-augmented generation (RAG-style) | Retrieval-augmented generation supplies relevant external knowledge at inference time. In this project the approach is constrained to eligible recipe facts, not unrestricted generation. | Models receive a limited set of permitted recipe facts rather than inventing recipes from general knowledge. |
| Structured LLM outputs and guardrails | Structured outputs restrict model responses to a defined schema. Guardrails are validation, permission and fallback mechanisms that prevent unsupported actions or invalid values. | Schema-constrained intent/actions, validation, time budgets and fallback forbid arbitrary model-controlled database writes. |
| Quantization and local inference | Quantization reduces the numerical precision used to store model weights, lowering memory and storage requirements with possible quality trade-offs. Local inference executes model predictions on locally controlled hardware. | Small GGUF models are selected by task to balance quality, latency, memory and operational cost. |
| Human-in-the-loop and evaluation | Human-in-the-loop review lets a person validate uncertain automated decisions. Model evaluation uses labelled cases and independent holdout sets to measure behavior on unseen inputs. | Uncertain ingredient mappings are reviewed; held-back labelled messages distinguish generalization from development-set accuracy. |
| MLOps and cost analysis | MLOps applies engineering and operations practices to models, their deployment, quality and runtime behavior. Cost analysis compares the full cost of serving useful requests, including infrastructure and maintenance. | Monitor inference outcomes, tokens, latency, resource use and fallback rates; compare total operating cost rather than assuming savings. |

### Technologies

| Technology | Usage | Why it fits this project |
| --- | --- | --- |
| Rust, Tokio, Axum, SQLx | API, transactions, domain rules, recipe ingestion and PostgreSQL access. | Planning and ingredient arithmetic must be enforced independently of AI, so Rust types and a shared rule layer serve both pipeline and HTTP API. Tokio/Axum handle concurrent I/O; SQLx locks dates and rechecks meal limits in SQL. The deterministic reference 3-day plan p95 was 53 ms versus 6.56 s with a real model, showing inference—not the basic rules path—is the larger measured latency component. This is not a Rust-versus-Python benchmark. |
| PostgreSQL 18, MySQL binlog | Catalog/plans/shopping persistence and change data capture from a read-only source. | The catalog contains roughly 1,400 recipes and the product stores transactional meals, servings and grocery lists. PostgreSQL can store these and vector data together; SQLite was considered simpler but concurrent saves are central. mysql_async reads binlog changes from one source, avoiding a separate Debezium deployment: the test recovered 15 edits and 5 deletions among 530 events. |
| Python, FastAPI, Uvicorn | Structured AI service and HTTP integration. | LLM calls, schema validation, prompt iteration and evaluation use Python libraries, while Rust retains database writes and business rules. FastAPI/Uvicorn expose a narrow HTTP boundary that permits fallback if the AI process fails; the cost is a second runtime and a network hop. This separation is deliberate, not a claim that Python is faster. |
| LangGraph, LangChain OpenAI integration | Conversation control and calls to OpenAI-compatible local model endpoints. | Conversation is restricted to known actions, clarification and confirmation before changes, not an autonomous agent. LangGraph represents those transitions explicitly; LangChain OpenAI integration calls compatible local endpoints without binding the service directly to a single model runtime. Direct calls and a custom state machine remain viable if this abstraction becomes unnecessary. |
| Qwen3.5-2B / 4B, GGUF, llama.cpp | Quantized local intent/menu inference and ingredient matching; model servers use the Mac's GPU. | The client requires local inference on a shared M4/16 GB machine. Quantized Qwen2B (intent/menu) and 4B (background ingredients) trade model capacity against response time and memory. On one 24-line ingredient set, 2B got 16 correct and 4B got 22 before guards; an independent intent set still scored just 78%. llama.cpp supports native GPU execution; these results do not prove total cost savings or independent ingredient superiority. |
| multilingual-e5-small | Semantic vector representations for recipe ranking. | The product handles Indonesian and English and needs to rank requests such as warm meals for rainy weather after strict filters. The small multilingual model supplies vectors; the design records an under-0.1-ms ranking scan for this catalog, so an additional vector database was not initially necessary. In ten example wishes the semantic ranking reached 65/100 relevant results versus 59/100 keyword results; improvement was not conclusive. |
| JSON Schema, num-rational | Validate model outputs/contracts and calculate exact fractional ingredient quantities. | AI outputs must select permitted recipe IDs and valid action fields, so JSON Schema checks structure before business validation. Rational arithmetic targets fractional serving ratios (e.g., 150 g/3 × 4 = 200 g) without repeated rounding. Fixture validation matched all 14,581 synthetic ingredient lines; neither technology validates ambiguous real source units by itself. |
| TypeScript, Vite | Planning, calendar, shopping and reviewer interfaces. | Four focused views share typed plan, date and ingredient representations. TypeScript helps keep state/actions consistent across planning, calendar and shopping; Vite packages static web assets for the local backend. A native mobile app is premature until the actual client platform integration is confirmed. |

### Tools and engineering workflow

| Tool | Usage | Why it fits the workflow |
| --- | --- | --- |
| Cargo, uv, pytest, Vitest | Reproducible dependencies, builds and tests of Rust, Python and frontend behavior. | There are three runtime boundaries: Rust rules/API, Python AI and TypeScript UI. Cargo tests locks and quantity calculations, pytest tests model contracts/guards, Vitest tests date/state/rendering logic; uv pins Python dependencies. Separate suites identify which subsystem regressed rather than labeling all failures as AI failures. |
| Playwright, Allure 3 | Requirement-linked unit/integration/E2E, performance and real-AI quality reporting. | The product journey crosses intent, recipe filtering, confirmation, calendar and grocery generation. Playwright drives the full UI; the combined Allure runner attaches native and real-model checks to the 36 gates. After logging changes it exposed a specific 8.5 s chat p95 failure instead of hiding it behind a functional pass. |
| Docker Compose | Separate local service, pipeline, AI gateway and PostgreSQL; native inference runs outside Docker. | The app, AI gateway, ETL and PostgreSQL must run beside other projects on one host. Compose defines isolated service networks and databases; the native llama.cpp server remains outside Docker because the Mac GPU is not exposed to the container as required. The trade-off is a host-network connection to configure and secure. |
| Prometheus, Grafana | Service, ETL, model latency, token usage, fallback and health dashboards. | The local-AI cost requirement calls for task-level inference outcomes, duration, token counts, fallback and catalog freshness. Prometheus scrapes these; Grafana provides separate service/ETL and LLM dashboards. Chat used ~2,170 tokens versus the 1,500 target in a reference run, illustrating why token metrics matter; they are not a complete cost calculation. |
| Alloy, Loki | Search structured service, pipeline, inference and deployment logs. | When local AI times out or the recipe pipeline skips a row, operators need to distinguish model, rule and source-data errors. Correlated service/pipeline/model events in Loki enable this without retaining user messages. Alloy also captures deployment logs so timing changes can be associated with the running version. |
| Git, GitHub | Source and version tracking. | Prompts, ingredient guards, lockfiles and evaluation fixtures evolve together. Git/GitHub can preserve and review those changes, preventing the 94% refined-set score from being confused with the 78% held-back score; the original QA report notes absent immutable app revision for that run. |

**Evidence:** [Requirements](../../experiments/ai-food-creative/REQUIREMENTS.md) · [Analysis](../../experiments/ai-food-creative/docs/ANALYSIS.md) · [Design](../../experiments/ai-food-creative/docs/DESIGN.md) · [QA](../../experiments/ai-food-creative/docs/TEST_RESULTS.md) · [Business validation](../../experiments/ai-food-creative/docs/BUSINESS_VALIDATION.md) · [Deployment](../../experiments/deployments-experiments/ai-food-creative/README.md)

## Architecture illustrations

Original diagrams reproduced from the project design. Design includes proposed LangGraph, LiteLLM and deployment split. Current operational setup uses native model servers and containerized services; do not claim unverified design components as implemented.

### Component diagram

*This original diagram is shown in the main points above.*

### Sequence diagram

```mermaid
sequenceDiagram
  actor U as User
  participant W as Web page
  participant S as Service
  participant D as Database
  participant L as Local AI
  U->>W: Days, ingredients, categories
  W->>S: POST /v1/plans/matches
  S-->>W: 4 recipes match, 9 needed, with alternatives
  U->>W: Accept "45 minutes or less"
  W->>S: POST /v1/plans
  S->>D: Read matches and meals already planned
  S->>L: Choose from these recipes only
  L-->>S: Choices
  S->>S: Check every rule
  S-->>W: Proposal, 3 days
  U->>W: Save day 1
  W->>S: POST /v1/meals
  S->>D: Lock the date, recheck limits, save
  S-->>W: Saved, or the reason it was refused
  U->>W: Make grocery list, 4 servings
  W->>S: POST /v1/grocery-lists
  S->>D: Scale, combine, store the list and its sources
  S-->>W: List by category
```

### How a request is answered

```mermaid
flowchart TB
  M["'Something warm for a rainy day,<br/>with chicken, under 45 minutes'"] --> A[Local AI separates<br/>criteria from wishes]
  A -->|chicken, 45 minutes| S[Semantic catalog<br/>finds the agreed meaning]
  S --> F[Exact filter<br/>official recipes only]
  A -->|warm, rainy day| V[Vector search<br/>ranks the filtered recipes]
  F --> V
  V --> T[Up to 40 recipes<br/>with their facts]
  T --> L[Local AI chooses<br/>the menu]
  L --> C[Plan checker] --> R[Plan and reply]
```

## Additional original technical diagrams

Open these for follow-up questions about integration, storage and data flow.

### System context diagram

```mermaid
flowchart LR
  U[Meal planner<br/>and shopper] --> S[Meal planning and<br/>grocery system]
  R[Catalog reviewer] --> S
  O[Operator and<br/>management] --> S
  C[(Client's recipe data<br/>read only)] --> S
  S -->|list as text| M[User's messaging app]
```

### Container diagram

```mermaid
flowchart TB
  B[Web page<br/>TypeScript] -->|HTTPS or localhost, JSON| A
  subgraph docker[Docker on the Mac]
    A[Main service<br/>Rust]
    Y[AI service<br/>Python, LangGraph]
    D[(PostgreSQL 18)]
  end
  subgraph native[Directly on the Mac]
    E[CDC and ETL pipeline<br/>Rust, with AI suggestions]
    L[llama.cpp server<br/>small chat model and<br/>embedding model]
  end
  G[LiteLLM gateway<br/>local models only]
  F[(Mobile database<br/>or export, read only)] --> E
  A -->|chat message, matching recipes| Y
  E -->|one line and a short list of candidates| Y
  Y --> G
  A -->|text for vectors| G
  E -->|text for vectors| G
  G --> L
  E -->|new version| D
  A --> D
  P[Prometheus and Grafana] -->|private port| A
```

### Data flow diagram

```mermaid
flowchart TB
  T[Ingredient line<br/>as written] --> P[Parse with rules]
  P --> K{Known ingredient<br/>by name or alias?}
  K -->|yes| OK[Approved by rule]
  K -->|no| H{Exactly one match in<br/>the client's mapping?}
  H -->|yes| S1[Approved by mapping,<br/>sampled for quality]
  H -->|no| AI[Local AI suggests from<br/>a short list, or 'none']
  AI --> G{Passes automatic<br/>checks?}
  G -->|yes| RV[Reviewer sees the suggestion]
  G -->|no| RN[Reviewer sees no suggestion]
  RV --> Y[Approved by person]
  RN --> Y
  RV -.->|not reviewed yet| Z[Shown as original text]
  RN -.->|not reviewed yet| Z
  OK --> PUB[Published catalog version]
  S1 --> PUB
  Y --> PUB
  Z --> PUB
```

### Entity relationship diagram

```mermaid
erDiagram
  CATALOG_VERSION ||--o{ RECIPE : contains
  RECIPE ||--o{ RECIPE_LINE : has
  RECIPE }o--o{ CATEGORY : "tagged with"
  INGREDIENT ||--o{ INGREDIENT_ALIAS : "also called"
  INGREDIENT |o--o{ RECIPE_LINE : identifies
  PRODUCT |o--o{ RECIPE_LINE : "named in"
  PLANNED_MEAL }o--|| RECIPE : uses
  PROPOSAL ||--o{ PROPOSAL_MEAL : offers
  PROPOSAL_MEAL }o--|| RECIPE : uses
  GROCERY_LIST ||--o{ GROCERY_ITEM : has
  GROCERY_LIST ||--o{ GROCERY_RECIPE : "made from"
  GROCERY_ITEM ||--o{ ITEM_SOURCE : "adds up"
  ITEM_SOURCE }o--|| RECIPE_LINE : "traces to"
```

### Task 1: hold the conversation

```mermaid
flowchart LR
  M[User message] --> R[Local AI chooses<br/>one action]
  R --> C{Allowed and<br/>clear?}
  C -->|no| Q[Ask one short question]
  C -->|yes| K{Changes something<br/>already saved?}
  K -->|yes| F[User confirms] --> X[Rules carry it out]
  K -->|no| X
  X --> P[Updated plan,<br/>reply and Undo]
```

### Sync from the mobile database (CDC)

```mermaid
flowchart LR
  subgraph client[Client side, read only]
    M[(Mobile database<br/>MySQL)] --> RP[(Read replica)]
  end
  RP -->|change log| DZ[Change reader<br/>chosen tables only]
  DZ --> FL{Real content<br/>change?}
  FL -->|no, a page view| SK[Count and skip]
  FL -->|yes| IN[(Change inbox)]
  IN --> ST[Same steps:<br/>validate to publish]
  ST --> RG[(RAG database<br/>recipes, meanings, vectors)]
  RG --> AI[Local AI]
  RP -.->|daily full comparison| ST
```

### Steps

```mermaid
flowchart TB
  SRC[(Client data<br/>read only)] --> E
  E[1. Extract<br/>copy allowed columns] --> RAW[(Raw copy<br/>never edited)]
  RAW --> V{2. Validate}
  V -->|file is unusable| STOP[Stop and alert.<br/>Users keep the current version]
  V -->|one bad row| QU[(Set aside<br/>with a reason)]
  V -->|good| T[3. Transform<br/>clean, parse, match]
  T --> L[(4. Load<br/>new version, not yet visible)]
  L --> R{5. Reconcile<br/>and check}
  R -->|fails| STOP
  R -->|passes| P[6. Publish<br/>switch in one step]
  P --> U[Users]
  L -.-> AI[Local AI suggests,<br/>people review]
  AI -.->|approved, next version| T
```
