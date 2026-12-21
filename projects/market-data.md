# Real-Time Multi-Exchange Market Data

**Repository:** [coin-market-data](https://github.com/dynmous91/coin-market-data.git)  
**Domain:** Backend, distributed systems, streaming data engineering, DevOps  
**Status:** Local working prototype connected to real exchanges. Public release not validated.

## Main points

### Business requirements and analysis

- **Problem:** fragmented BTC/USDT prices across three exchanges; unreliable freshness and missing historical records.
- **Scope:** nine quotations, normalized IDR comparisons, live updates, permanent second-level history and gap recovery.
- **Findings:** Binance/Tokocrypto share one market; a healthy feed may be quiet for minutes. Trade freshness is distinct from connection health.
- **Targets:** 1,000 viewers; update p95 ≤1 s; detection ≤10 s; recovery ≤30 s.

### Architecture and process

```mermaid
flowchart LR
  AI[Indodax adapter] --> Q[Quote store<br/>one writer]
  AB[Binance adapter] --> Q
  AT[Tokocrypto adapter] --> Q
  H[Health evaluator<br/>1 s tick] --> Q
  Q --> N[Normalizer and comparison]
  N --> D[Publisher<br/>500 ms window]
  D --> X[Snapshot API and event stream]
  Q --> OB[Metrics and disruption log]
  AI --> R[Recorder]
  AB --> R
  AT --> R
  R --> DB[(PostgreSQL)]
  G[Gap repairer] --> DB
  DB --> HA[History API]
```

*Original component diagram; deployment details may be proposed rather than production-validated.*

- **Live path:** exchange WebSocket/REST → provider adapters → in-memory quotation state → normalization/freshness checks → SSE (500 ms publishing window).
- **Durable path:** trades → second-level aggregation → disk queue → monthly-partitioned PostgreSQL → history API and aggregated intervals.
- **Recovery:** isolate faulty feeds, reconnect/confirm prices, repair missing history; disclose unrecoverable gaps. Live delivery does not wait for database writes.
- **Example:** 100,000 USDT × Rp16,000/USDT = Rp1.6 billion/BTC. Retain original price and conversion timestamp; exclude invalid comparisons.

### Knowledge and technology decisions

- **Async I/O:** Tokio multiplexes waiting sockets rather than creating a blocking OS thread per viewer.
- **Backpressure:** bounded buffers and fresh snapshots protect healthy consumers from stalled ones.
- **PostgreSQL:** estimated 12 GB/year of second-level history; supports transactional checkpoints, unique records and partitions. No additional store justified yet.
- **SSE:** one-way server-to-browser stream; exchange inputs use WebSocket.
- **DevOps:** Prometheus/Grafana measure feed health and latency; Alloy/Loki trace failures via request/gap IDs; Compose provides local deployment.

### Testing and results

| Metric | Target | Observed |
| --- | --- | --- |
| Functional regression | All pass | 124/124 |
| Earlier capacity | 1,000 viewers | 1,000 for 30 min, 8,425 trades/s |
| Update p95 | ≤1 s | 480 ms |
| Detection / recovery | ≤10 s / ≤30 s | 6.5 s / 0.5 s |
| Real historical interruption | Repair or disclose gap | All nine quotations repaired after 10.5 min |

**Conclusion:** demonstrated independent live/durable processing and local recovery. Earlier load results are not fresh production benchmarks; endurance, bandwidth, TLS and off-site recovery remain open.

---

## Technical reference

Detailed requirements, concepts, selection rationales, evidence and additional diagrams for deeper study.

## 1. Requirements and analysis

- Collect nine quotations (BTC/IDR, BTC/USDT, USDT/IDR on each exchange), publish updates, display original and normalized prices, and support history and point-in-time lookup.
- Reliability: detect disruption within 10 seconds, recover within 30 seconds, serve 1,000 simultaneous consumers at p95 update latency ≤1 second; preserve history or identify gaps.
- Analysis found that Binance and Tokocrypto share the same market; counting them independently is misleading. A BTC/IDR feed went 486 seconds without a trade while healthy, proving that trade age and connection health must be separate. Conversion must use a valid same-exchange USDT/IDR rate.

## 2. Architecture and end-to-end workflow

The original component and sequence diagrams below show the system's two independent paths.

1. **Ingest:** provider-specific adapters receive WebSocket messages and confirm latest prices using REST. Normalize currency, timestamps and quotation identity.
2. **Serve:** update in-memory state, compute freshness/comparison, coalesce changes within a 500 ms publication window, and push snapshots/updates through SSE.
3. **Persist:** aggregate per-second price records, queue on disk, commit to monthly-partitioned PostgreSQL, and maintain minute/hour/day summaries.
4. **Recover:** reconnect silent feeds; repair missing history using exchange APIs, or explicitly mark gaps. A database lock coordinates active and standby recorders.
5. **Expose:** `/v1/markets`, `/v1/stream`, `/v1/history`, `/v1/history/at`; private health, metrics and generated OpenAPI contracts.

**Illustrative input/output:** BTC/USDT = 100,000 and USDT/IDR = Rp16,000 gives Rp1.6 billion per BTC. Keep the original quotation, rate timestamp and validity. If conversion is unreliable, withhold the comparison.

## 3. Engineering across domains

| Domain | Design and rationale |
| --- | --- |
| Backend | Rust/Tokio/Axum, typed adapters and bounded SSE buffers. Replace lagging snapshots and disconnect stalled viewers, isolating clients. Live processing never waits for history writes. |
| Data engineering | Heterogeneous feeds → normalized trades → second-level records → durable queue → partitioned history and summaries. Checkpoints, consistent reads and repair prevent misleading completeness. |
| Security and correctness | Input validation, separate database roles and private operator endpoints; preserve source and freshness. HTTPS and external data rights remain open. |
| AI | Not required: deterministic market data and arithmetic are sufficient. Avoid an unnecessary probabilistic dependency. |
| DevOps | Local Compose deployment, Prometheus/Grafana observability, Loki/Alloy structured logs and request IDs, deployment/rollback scripts and local backup/restore verification. |

## 4. Testing and results

| Test | Target | Observed | Interpretation |
| --- | --- | --- | --- |
| Latest unit/integration/browser tests (20 Dec) | All pass | **124/124** (56/39/29) | Functional pass |
| Earlier simulated capacity | 1,000 viewers | 1,000 for 30 min; 8,425 trades/s | Pass for tested build |
| Delivery p95 | ≤1 s | **480 ms** | 52% below target |
| Service memory/CPU | 256 MB / 50% of one core (proposed) | 39 MB peak / 18% average | Efficient in measured workload |
| Disruption detection / recovery | ≤10 s / ≤30 s | 6.5 s / 0.5 s | Met |
| Real historical recovery | Repair or disclose gap | Nine pairs repaired after 10.5-minute stop | Observed real-exchange recovery |
| Overload | Bound connections, preserve healthy viewers | 1,200 admitted; 6,000 excess rejected; canary p95 397 ms | Graceful degradation |

**Senior engineering conclusion:** A design separating latency from durability met working targets locally. The latest full regression did not rerun 30-minute/overload tests; 72-hour endurance remains open. Updates average 1.2 KB versus 450 bytes estimated, so outbound bandwidth needs attention. No production SLA or trading results are claimed.

## 5. Engineering trade-offs and open questions

- **Why SSE instead of WebSocket for browsers?** Delivery is one-way; SSE provides a simple persistent event stream. Exchange inputs still use WebSocket.
- **What happens if the database fails?** Live prices remain available; the disk queue accumulates records for retry. Recovery is tested locally, not unlimited.
- **What would you improve first?** Fresh load/endurance tests, production TLS, backup/RPO/RTO, alerts and network cost.

## 6. Concepts, technologies and tools applied

Definitions explain the underlying engineering knowledge. Selection rationales specify the requirement/workload, mechanism, trade-off and observed evidence where available. Measured results describe the complete tested implementation; they do not establish that one technology alone caused the result. Untested alternatives are not presented as inferior.

### Concepts and knowledge

| Concept | Meaning / intuition | How it is applied |
| --- | --- | --- |
| Asynchronous programming and concurrency | Async I/O allows a task to suspend while waiting for network or disk operations. Concurrency allows multiple tasks to make progress during overlapping periods; it does not necessarily mean parallel CPU execution. | Independent feed connections and concurrent SSE consumers use async I/O rather than blocking a thread per connection. |
| Event-driven architecture and publish/subscribe | Event-driven systems react to incoming changes instead of continuously polling. Publish/subscribe decouples producers of events from the consumers interested in them. | Trade events update shared market state and trigger batched publications. |
| Adapter pattern and separation of concerns | An adapter translates an external interface into a consistent internal contract. Separation of concerns assigns distinct responsibilities to components so each can change independently. | Exchange-specific protocols are translated into a shared quotation model; live delivery, history and recovery remain separate responsibilities. |
| Backpressure and fault isolation | Backpressure controls work when producers outpace consumers. Fault isolation limits the impact of an unhealthy dependency or consumer on the rest of the system. | Bounded viewer buffering, resnapshotting and disconnection prevent slow consumers from harming healthy ones. |
| Stream processing and time-series aggregation | Stream processing transforms records continuously as they arrive. Time-series aggregation summarizes timestamped measurements into intervals such as seconds, minutes or hours. | Incoming trades become per-second records, then minute/hour/day summaries; exchange timestamps determine ordering and freshness. |
| Durability, idempotency and consistency | Durability means committed data survives a failure within the defined storage guarantees. Idempotency means repeating an operation does not change its intended result; consistency means state obeys defined invariants. | Disk queue, recording checkpoints, consistent history queries and a database advisory lock support retry/recovery without conflicting recorder writes. |
| Data modeling and precision | Data modeling defines entities, relationships and valid representations. Decimal arithmetic preserves base-10 values without binary floating-point rounding artifacts. | Currency arithmetic uses decimal types; origin, conversion metadata and gaps are preserved rather than inferred. |
| Reliability engineering and API contracts | Reliability engineering designs for predictable behavior during normal operation and failures. An API contract specifies request formats, responses, errors and behavior expected by callers. | Health states, reconnect/reconciliation, request IDs, typed errors and generated API descriptions make behavior observable and testable. |

### Technologies

| Technology | Usage | Why it fits this project |
| --- | --- | --- |
| Rust, Tokio, Axum | Asynchronous backend runtime, network tasks and HTTP/SSE handlers. | The service must keep three exchange feeds and up to 1,000 browser connections open while recording 8,425 trades/s in the test workload. Tokio multiplexes waiting sockets as async tasks; Axum supplies streaming responses without one OS thread per viewer. The Rust implementation measured 480 ms p95, 39 MB peak and 18% of one CPU core in the earlier load test. Go and Node.js are viable; no cross-language benchmark establishes Rust superiority. |
| SQLx, PostgreSQL 18 | Typed database access, transactional history, partitioning and aggregation. | The design estimates ~12 GB/year of one-second history rather than ~410 GB/year for every trade. Monthly partitions, decimal columns, durable transactions and SQL aggregates cover that scale in one database. SQLx permits explicit checkpoint/upsert/locking SQL. TimescaleDB or ClickHouse could be reconsidered for raw-trade retention, but were not required or benchmarked. |
| tokio-tungstenite, reqwest | Exchange WebSocket subscriptions and HTTP REST confirmation/backfill requests. | The three exchanges provide continuing WebSocket events and REST requests for a latest-trade confirmation and historical repair. Both clients can run on Tokio and carry TLS connections; this avoids a second network runtime. A REST-only design would require polling and could miss intervening trades. |
| rust_decimal, Serde | Precise financial arithmetic and structured data serialization. | BTC/USDT × USDT/IDR can lose decimal accuracy when represented in binary floating-point, which matters when cross-exchange price differences are small. rust_decimal represents base-10 values and Serde serializes the typed quotation, source and timestamp. The decision protects numerical correctness rather than claiming better speed. |
| Utoipa, OpenAPI, Swagger UI | Generate and publish the API reference from backend contracts. | The API includes snapshot, history and SSE contracts with freshness/gap metadata and multiple error cases. Utoipa derives the OpenAPI description from Rust types, reducing the need to manually synchronize a separate spec; regression tests compare actual answers with documented schemas. Swagger UI exposes the private reference without constructing a documentation frontend. |
| TypeScript, Vite | Browser market view, historical charts and client event handling. | There is one primary screen with nine quotations and a historical chart. TypeScript models snapshot/update event shapes and nullable prices; Vite builds static assets served by the Rust service. A large UI framework would introduce additional runtime/build dependencies for this limited interface; no comparative frontend benchmark was run. |

### Tools and engineering workflow

| Tool | Usage | Why it fits the workflow |
| --- | --- | --- |
| Cargo, Clippy | Builds, Rust unit/integration tests, linting and custom release-mode load/stress harnesses. | The network and timing behavior is implemented in Rust, so Cargo compiles release-mode harnesses exercising the real service, including simulated feeds, 1,000 consumers and overload. Clippy catches static issues before such runtime checks; it does not measure latency or prove concurrency correctness. |
| Playwright, Allure 3 | Browser automation and QA evidence organized by business scenario. | Unit tests cannot establish that SSE reconnection, history charts and freshness labels work in the actual browser. Playwright exercises those journeys; Allure retains the requirement ID, scenario, steps, outcome and evidence. The latest full functional run covered 56 unit, 39 integration and 29 browser scenarios. |
| Docker Compose, GitHub Actions | Reproducible local infrastructure and CI configuration; complete hosted delivery not yet verified. | The experiment needs one local PostgreSQL service, an app and monitoring components; Compose supplies their networks, volumes and dependency configuration without a cluster. GitHub Actions is configured to run reproducible repository/image checks, but the hosted integration run failed on missing version metadata. |
| Prometheus, Grafana | Service and exchange health, latency, recording and resource metrics. | The 1 s delivery target, 10 s disruption target and 30 s recovery target require tracking histograms, feed availability and recording gaps over time. Prometheus scrapes and evaluates these signals, while Grafana shows their trends and deployment changes; logs alone would not quantify percentile latency. |
| Alloy, Loki | Collect and search structured application/deployment logs. | During feed interruptions, a request ID or gap ID needs to link events across recovery and history logic. Alloy tails application files and forwards them to Loki, where operators can filter events by these identifiers alongside metrics. File collection avoids granting access to the privileged Docker socket. |
| Git, GitHub | Version control and repository sharing. | Capacity results depend on the tested build: Git records implementation/configuration revisions and GitHub associates source with review and CI changes. This makes it possible to distinguish the earlier 30-minute benchmark from the newer functional regression; it does not by itself guarantee all evidence has an immutable build ID. |

**Evidence:** [Requirements](../../experiments/market-data/REQUIREMENTS.md) · [Analysis](../../experiments/market-data/docs/ANALYSIS.md) · [Design](../../experiments/market-data/docs/DESIGN.md) · [Results](../../experiments/market-data/docs/TEST-REPORT.md) · [README](../../experiments/market-data/README.md) · [Deployment](../../experiments/deployments-experiments/market-data/README.md)

## Architecture illustrations

Original diagrams reproduced from the project design. Design includes planned HTTPS reverse proxy and off-site backup; not yet deployed.

### Component diagram

*This original diagram is shown in the main points above.*

### Sequence diagram

```mermaid
sequenceDiagram
  participant E as Exchange
  participant A as Adapter
  participant S as Store
  participant P as Publisher
  participant V as Viewer
  A->>E: connect and subscribe
  A->>E: read latest trade by REST
  E-->>A: latest trade
  A->>S: accept trade, feed confirmed
  V->>P: open event stream
  P-->>V: full snapshot
  E-->>A: new trade
  A->>S: accept if newer
  S->>P: state changed
  P-->>V: changed quotations within 500 ms
  Note over E,A: connection goes silent
  A->>S: no reply for 7 s, mark stale
  P-->>V: stale status
  A->>E: reconnect, resubscribe, read latest
  A->>S: confirmed, mark current
  P-->>V: current status and new time
```

## Additional original technical diagrams

Open these for follow-up questions about integration, storage and data flow.

### System context diagram

```mermaid
flowchart LR
  IDX[Indodax] -->|trades| CMD
  BIN[Binance] -->|trades| CMD
  TKO[Tokocrypto] -->|trades| CMD
  CMD[Market Data] -->|live prices and status| C[Customers and traders]
  CMD -->|metrics, status, alerts| O[Operators]
```

### Container diagram

```mermaid
flowchart LR
  B[Browser<br/>market view] -->|HTTPS, HTTP/2| P[Reverse proxy<br/>TLS, static files, limits]
  P -->|snapshot, event stream, history| S[Market data service<br/>single process]
  S -->|one-second records| DB[(PostgreSQL<br/>permanent history)]
  S --- SP[(Local disk queue)]
  DB -->|backups| BK[(Off-site storage)]
  S -->|WebSocket and REST| E[Three exchanges]
  M[Prometheus] -->|scrapes private port| S
  M --> G[Grafana<br/>operator dashboard]
  M --> A[Alertmanager]
```

### Data flow diagram

```mermaid
flowchart LR
  T[Every trade] --> B[One-second record<br/>closes 2 s after the second ends]
  B --> K[Local disk queue]
  K --> S1[(price_1s)]
  X[Exchange history API] -->|repairs| S1
  X -->|Indodax minute repairs| M1
  S1 --> M1[(price_1m)] --> H1[(price_1h)] --> D1[(price_1d)]
```

### Entity relationship diagram

```mermaid
erDiagram
  QUOTATION ||--o{ PRICE_1S : has
  QUOTATION ||--o{ PRICE_ROLLUP : summarised_in
  QUOTATION ||--o{ RECORDING_GAP : may_have
  QUOTATION ||--o{ STATUS_PERIOD : has
  QUOTATION {
    smallint id PK
    text exchange
    text pair
    text liquidity_group
    timestamptz recording_started_at
  }
  PRICE_1S {
    smallint quotation_id PK
    timestamptz second PK
    numeric open
    numeric high
    numeric low
    numeric close
    numeric base_volume
    int trade_count
    smallint source
  }
  PRICE_ROLLUP {
    smallint quotation_id PK
    timestamptz bucket PK
    numeric open
    numeric high
    numeric low
    numeric close
    numeric base_volume
    int trade_count
    smallint detail
  }
  RECORDING_GAP {
    bigint id PK
    smallint quotation_id FK
    timestamptz started_at
    timestamptz ended_at
    text state
    text repaired_detail
  }
  STATUS_PERIOD {
    bigint id PK
    smallint quotation_id FK
    text status
    text reason
    timestamptz started_at
    timestamptz ended_at
  }
```

### Quotation states

```mermaid
stateDiagram-v2
  [*] --> Unavailable
  Unavailable --> Current: connected, subscribed, latest trade confirmed
  Current --> Stale: feed lost or audit mismatch
  Stale --> Current: latest trade confirmed
  Stale --> Unavailable: 30 s without recovery
```
