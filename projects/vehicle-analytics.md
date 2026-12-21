# Connected Vehicle Analytics

**Repository:** [vehicle-streaming](https://github.com/dynmous91/vehicle-streaming.git)  
**Domain:** Backend, IoT data engineering, distributed processing, DevOps  
**Status:** Working local deployment on simulated telemetry; ready for client acceptance testing according to the latest report, not production.

## Main points

### Business requirements and analysis

- **Problem:** vehicle owners lack understandable driving, fuel, status and maintenance information.
- **Scope:** live/batch ingestion, trip reconstruction, ownership privacy, historical analytics and daily result files.
- **Findings:** duplicate stream/daily rows; delayed events; ambiguous missing/zero signals; lifetime odometer differs from trip distance.
- **Target workload:** 10,000 vehicles, 1,500 readings/s and 50 page requests/s; batch p95 ≤500 ms, page p95 ≤300 ms, trip p95 ≤120 s.

### Architecture and process

```mermaid
flowchart LR
  platform[Client platform] -->|HTTPS batches,<br/>private port| server
  platform -->|daily file| incoming[/Incoming folder/]
  incoming --> worker
  browser[Web page] -->|JSON, public port| server
  subgraph system [Vehicle analytics]
    server[Server<br/>input, status, health, API]
    worker[Worker<br/>trips, totals,<br/>files, cleanup]
    db[(PostgreSQL<br/>recent readings, results)]
    files[/Day files<br/>finished days/]
    server --> db
    worker --> db
    worker --> files
  end
  worker --> outgoing[/Outgoing folder<br/>result files/]
  outgoing --> platform
  server -.->|metrics| monitoring[Existing Prometheus<br/>and Grafana]
  worker -.->|metrics| monitoring
```

*Original container diagram; current tests use simulated vehicles rather than actual client telemetry.*

- **Server:** gzip CSV (126-column contract) → validate, normalize, consent → transaction containing readings, current status and work marker → acknowledge after commit.
- **Worker:** retrieve pending data → calculate trips/behavior/fuel → update summaries and generate result files.
- **Reconciliation:** daily files recover missing live readings; vehicle/timestamp keys deduplicate; delayed events trigger trip recalculation.
- **Storage:** transactional PostgreSQL for recent data/results; compressed Parquet day files for historical readings; DuckDB for analytical experiments.
- **Example:** odometer 27,114 km → 27,124 km during an ignition-on/off interval = 10 km illustrative trip, not lifetime mileage.

### Knowledge and technology decisions

- **Idempotency and atomicity:** commit before acknowledging; retries do not create duplicate records.
- **Event-time processing:** calculate from reading time, not arrival time; late data can alter trips.
- **SQL optimization:** batch ownership/status updates and composite ownership/day index reduce round trips and scans.
- **Columnar storage:** Arrow/Parquet/Zstandard; synthetic storage benchmark reduced 182 to 6.1 bytes/reading (~30×).
- **DevOps and QA:** Rust/Tokio server-worker roles, Python simulation independent of Rust logic, k6 load testing, Prometheus/Grafana, Loki logs without owner identifiers.

### Testing and results

| Metric | Target | Observed |
| --- | --- | --- |
| QA after fixes | All 64 scenarios | 54/64 → 64/64 |
| Design load (15 min, quiet host) | No loss | 1,349,900 accepted/stored |
| Batch / page p95 | ≤500 / 300 ms | 20 / 13 ms |
| Trip delay p95 | ≤120 s | 7 s |
| Stress batch p95 | ≤500 ms at 3k rows/s | 85 ms at 3k; 159 ms at 6k |

**Conclusion:** local synthetic acceptance evidence is positive; busy-host tests missed page/trip targets, and an older 910 s result was a measurement artifact. Real telemetry, server benchmarks and client approval remain open.

---

## Technical reference

Detailed requirements, concepts, selection rationales, evidence and additional diagrams for deeper study.

## 1. Requirements and analysis

- Process live vehicle data and daily files; produce driving history, distance/time, fuel and behavior analytics, current status, warnings and maintenance information.
- Preserve accepted data, avoid double counting, restrict data to correct ownership, and expose unknown/stale information.
- Design targets: 1,500 readings/s, 50 page requests/s, 500 ms batch p95, 300 ms page p95, 120 s trip publication p95.
- Analysis found duplicate stream/daily input, ambiguous zero/missing values, inconsistent unit and formula definitions, sensor differences and ownership boundaries. Maximum odometer is lifetime distance, not trip distance.

## 2. Architecture and end-to-end workflow

1. **Ingest:** receive gzip CSV batches (up to 500 rows) on a private API; validate fields from the 126-column contract, normalize units and check consent.
2. **Commit:** store readings, latest status and pending processing work in one transaction; return accepted/repeated/refused counts only after commit.
3. **Analyze:** worker retrieves affected vehicle data, determines trips, calculates distance, fuel/behavior and summaries, and commits recalculated results.
4. **Reconcile:** daily files recover missed rows. Vehicle/timestamp identity prevents double-counting. File fingerprints and progress allow interrupted processing to resume.
5. **Store and serve:** PostgreSQL supports transactional recent data and owner APIs; completed days move to compressed Parquet. Owner pages expose status, history, health and service information. Worker produces two daily result files.
6. **Operate:** deployed server, worker, simulator, database and exporter are locally monitored. Live panel uses real saved simulator readings.

**Illustrative example:** ignition-on at odometer 27,114 km and ignition-off 20 minutes later at 27,124 km produces a 10 km trip. A delayed intermediate reading is reconciled and the trip recalculated rather than duplicated.

## 3. Engineering across domains

| Domain | Design and rationale |
| --- | --- |
| Backend | Rust service + separate worker, transactional acknowledgement, ownership authorization, retry-safe writes, bounded batches and backpressure. |
| Data engineering | Streaming + daily batch ingestion, schema normalization, event deduplication, reconciliation, late-data recalculation, partitioned columnar history, materialized summaries and exported results. |
| Performance | Batched SQL replaces ~1,000 individual statements per 500-vehicle batch; composite index (ownership_id, local_day) narrows owner trip lookup. |
| Security/privacy | Consent/ownership boundaries, deletion, private input token and no VIN/user ID/token in logs. Actual client authentication and health approval still open. |
| AI | No AI needed for deterministic telemetry calculations. Simulator supplies independent ground truth; predictive maintenance is not an implemented feature. |
| DevOps | Separate container roles, Prometheus/Grafana, structured request/job logs, deployment checks, rollback and backup/restore. |

## 4. Testing and results

### Storage architecture experiment (synthetic 1.3 million readings)

| Measure | Wide table | Compressed day files |
| --- | ---: | ---: |
| Bytes/reading | 182 | **6.1** (~30× smaller) |
| Daily backup | 36.4 MB | 0.26 MB |
| One-month analysis | 79 ms | 10 ms |

### Functional and performance (latest report, 21 Dec)

| Metric | Target | Latest observed | Verdict |
| --- | --- | --- | --- |
| Unit/integration/E2E/load/stress | 64 scenarios | **54/64 → 64/64** | Retest pass |
| Design load | 10k vehicles, 1,500 rows/s, 50 requests/s, 15 min | 1,349,900 accepted and stored | No loss in quiet-host run |
| Batch p95 | ≤500 ms | 20 ms | Pass in quiet-host run |
| Page p95 | ≤300 ms | 13 ms | Pass in quiet-host run |
| Trip delay p95 | ≤120 s | 7 s | Pass in quiet-host run |
| Stress | 3,000 rows/s within 500 ms | 85 ms; 6,000 rows/s at 159 ms | Design throughput exceeded |
| Daily file | ≤2 h, exact trips | 5.403M rows; outputs in 2.5 min, 3,000/3,000 trips | Pass |

**Important qualification:** busy-host runs missed page/trip targets (585 ms and 158 s). Earlier 910 s trip latency was a measurement artifact: trips from a previous run without ignition-off were incorrectly counted; corrected test measures trips ending within its own run. The two P0 defects were fixed (unsupported warning category and extreme calendar overflow). These are synthetic local measurements, not production guarantees.

## 5. Engineering trade-offs and open questions

- **Why separate the server and worker?** Ingestion acknowledgements and latest status should not wait for expensive trip reconstruction.
- **How handle retries and lost data?** Commit before acknowledgement; deduplicate repeated rows; reconcile missing readings through daily files.
- **How investigate slow SQL?** Observe query plans and locks, combine per-vehicle updates into batch statements and index by ownership plus time.
- **Next:** validate client contracts/health guidance, real authentication, load on planned server and operational acceptance.

## 6. Concepts, technologies and tools applied

Definitions explain the underlying engineering knowledge. Selection rationales specify the requirement/workload, mechanism, trade-off and observed evidence where available. Measured results describe the complete tested implementation; they do not establish that one technology alone caused the result. Untested alternatives are not presented as inferior.

### Concepts and knowledge

| Concept | Meaning / intuition | How it is applied |
| --- | --- | --- |
| Asynchronous processing and workload separation | Asynchronous processing moves work that need not complete in the request-response path to a separate execution path. Workload separation allows ingestion and analytics to have different resource and latency requirements. | Ingestion/API server accepts readings; separate worker computes trips, totals and result files. |
| Transactional integrity and idempotency | A transaction commits related changes together or rolls them back. An idempotent operation has the same intended effect when retried, which is essential when acknowledgements may be lost. | Confirm only committed batches; identify repeated vehicle/timestamp rows and safely retry. |
| Stream and batch processing | Stream processing consumes records continuously; batch processing handles groups of records at defined times. Combining them gives both fast updates and reconciliation. | Continuous telemetry provides current state; daily files reconcile missed/changed readings and trigger recalculation. |
| Event-time processing and stateful aggregation | Event time is when a reading happened, not when the server received it. Stateful aggregation groups events into trips using prior state, and recalculates results when older events arrive. | Ordered readings and ignition transitions define trips; late readings recompute affected time periods. |
| Data modeling, normalization and quality | Data modeling defines the meaning of records and relationships. Normalization converts inconsistent formats to common representations; quality checks detect invalid, missing or conflicting values. | Validate source columns, convert units, distinguish unknown values and derive vehicle-specific analytics. |
| Columnar storage and retention | Columnar storage groups values by column, enabling compression and efficient reads of selected fields. Retention policy specifies how long data remains at each storage tier. | Parquet compressed day files reduce historical volume; recent data and derived summaries remain transactionally queryable. |
| SQL optimization and indexing | SQL optimization reduces work and round trips through improved queries, batching and execution plans. An index helps the database find matching rows without scanning unnecessary records. | Batch ownership/status updates and composite ownership/day indexing reduce round trips and broad scans. |
| Access control and privacy by design | Access control determines which data and operations a caller may access. Privacy by design minimizes sensitive data exposure throughout storage, processing, access and logging. | Ownership-period checks, consent filtering, deletion and redacted logs limit exposure. |
| Backpressure and performance engineering | Backpressure slows or rejects excess work to keep the system within resource limits. Performance engineering measures and improves throughput, latency and resource consumption against explicit workloads. | Bounded batch handling, retryable busy responses, workload tests, query plans and regression evidence. |

### Technologies

| Technology | Usage | Why it fits this project |
| --- | --- | --- |
| Rust, Tokio, Axum, SQLx | Ingestion endpoints, owner API, worker and transactional database access. | At 10,000 vehicles, design traffic is 1,500 readings/s plus 50 page requests/s; ingestion must acknowledge persistence while calculations continue independently. Rust shares parser/domain rules between server and worker, Tokio/Axum handle concurrent network I/O and SQLx provides explicit batch transactions. Quiet-host tests measured 20 ms batch and 13 ms page p95 with 31 MB peak server/worker memory. Other languages remain viable; those metrics describe the implementation only. |
| PostgreSQL 18 | Recent readings, ownership, status, work markers, trips and summaries. | Accepted readings, latest status and work markers must commit together. PostgreSQL transactions/unique keys support retry-safe vehicle/timestamp ingestion; a work table eliminates a separate queue and its cross-system consistency problem. Composite indexing and batched statements addressed a measured SQL bottleneck. Kafka could be reconsidered at 100,000 vehicles if the planned 15,000 rows/s exceeds this architecture. |
| Apache Arrow, Apache Parquet, Zstandard | Columnar historical data serialization and compression. | The separate synthetic storage experiment measured 182 versus 6.1 bytes per reading (~30× smaller), 36.4 MB versus 0.26 MB daily backup, and 79 versus 10 ms one-month analysis. Arrow/Parquet/Zstandard support typed columnar data and compression; actual vehicle entropy may differ. TimescaleDB/ClickHouse were considered but not benchmarked; they would add another database to operate. |
| Python, DuckDB, psycopg | Fleet simulator, independent expected results and analytical storage experiments. | The simulator must produce independent known answers for varied vehicle behavior so the implementation is not validating itself. Python defines repeatable fleet scenarios; psycopg interacts with PostgreSQL, while DuckDB reads Parquet directly to compare storage/query layouts without running another database server. |
| CSV, gzip, SHA-256 | Source batch/file contract, network compression and file fingerprints for reconciliation. | The client contract has 126 CSV columns and permits gzip; the design reports roughly 530 raw versus 120 gzipped bytes per row. Keeping CSV avoids modifying platform integration, while SHA-256 file fingerprints catch repeat content even if names match or files are resent. The fingerprint is for identity, not authentication. |
| TypeScript, Vite | Vehicle status, trip, behavior and maintenance interface. | The four owner views display a limited set of daily/weekly chart points and uncertain sensor values. TypeScript models those nullable status/ownership responses; Vite packages the standalone demo, with the client app expected to replace or integrate the UI. There is no evidence that a particular framework improves backend throughput. |

### Tools and engineering workflow

| Tool | Usage | Why it fits the workflow |
| --- | --- | --- |
| Cargo, Clippy, rustfmt | Build, unit/integration tests, linting and formatting for server/worker. | The same compiled backend roles share parsing/domain rules. Cargo runs native cases such as timestamp overflow and transaction interfaces; Clippy/rustfmt provide static checks and formatting. The extreme calendar failure was fixed with checked date arithmetic and verified through regression, not merely linting. |
| uv, pytest, Vitest | Python simulation and frontend test workflows. | Simulation needs reproducible vehicle inputs and ground truth independently of Rust. uv pins Python dependencies, pytest checks the simulation, and Vitest targets owner-page logic such as warning categories and local dates before costly browser tests. |
| k6 | Repeatable design-load, above-design stress and overload recovery experiments. | The defined load combines 1,500 rows/s and 50 page requests/s for 15 minutes, with stress stages at 3,000 and 6,000 rows/s. k6 controls these arrival profiles and exposes busy responses and latency. Its trip-delay measurement was corrected after detecting contamination from a previous run. |
| Playwright, Allure 3 | Browser E2E and requirement-linked QA reports with test evidence. | The system must show correct trip/status information to the correct owner, handle browser errors and support deletion after actual backend processing. Playwright runs these workflows; Allure maps unit, integration, E2E, load and stress scenarios to requirements, capturing the 54/64 to 64/64 remediation. |
| Docker Compose | Local service roles, simulator, isolated QA and operational databases. | The server, worker, simulated fleet and PostgreSQL need separate processes, shared persistent data and test isolation. Compose provisions an independent QA database and configurable resource limits (512 MB in the load test) without altering development data. Single-host success is not a production capacity guarantee. |
| Prometheus, Grafana, Alloy, Loki | Worker/ingestion metrics, live dashboards, resource visibility and searchable structured logs. | Ingestion p95, page p95 and trip-publication delay are distinct objectives. Prometheus/Grafana reveal queue/worker and database behavior; structured logs via Alloy/Loki help correlate slow transactions, retries and releases. The quiet-versus-busy host results show why host metrics matter alongside endpoint timings. |
| Git, GitHub | Source and version control. | The batching/index changes and correction to trip-delay tests must be traceable independently; Git/GitHub record implementation and test changes so the initial 54/64 result is not conflated with the 64/64 retest. |

**Evidence:** [Requirements](../../experiments/vehicle-analytics/REQUIREMENTS.md) · [Analysis](../../experiments/vehicle-analytics/docs/ANALYSIS.md) · [Design](../../experiments/vehicle-analytics/docs/DESIGN.md) · [Storage experiment](../../experiments/vehicle-analytics/docs/STORAGE-EXPERIMENT.md) · [Latest QA](../../experiments/vehicle-analytics/docs/TEST-REPORT.md) · [Deployment](../../experiments/deployments-experiments/vehicle-analytics/README.md)

## Architecture illustrations

Original diagrams reproduced from the project design. Design depicts the intended client platform; current deployment uses simulated telemetry.

### Component diagram

```mermaid
flowchart TB
  subgraph server [Server]
    adapter[Log reader] --> check[Checks and<br/>consent filter]
    check --> store[Reading store]
    check --> status[Status rules]
    status --> health[Health rules]
    access[Ownership check] --> api[Owner API]
  end
  subgraph worker [Worker]
    queue[Work picker] --> trips[Trip rules]
    trips --> behavior[Behavior rules]
    trips --> fuel[Fuel rules]
    behavior --> totals[Daily totals]
    fuel --> totals
    totals --> results[Result files]
    clean[Day files<br/>and cleanup]
  end
```

### Sequence diagram

```mermaid
sequenceDiagram
  participant P as Client platform
  participant S as Server
  participant D as PostgreSQL
  participant W as Worker
  P->>S: Batch of log rows
  S->>S: Check, translate, apply consent
  S->>D: One transaction: readings, status,<br/>health, work for the worker
  D-->>S: Saved
  S-->>P: Accepted, repeated and refused counts
  Note over S,P: Confirmed only after saving.<br/>No answer means: send again
  W->>D: Take one vehicle that is due
  W->>D: Read its readings from the affected trip onwards
  W->>W: Calculate trips and totals
  W->>D: One transaction: replace trips and days
```

## Additional original technical diagrams

Open these for follow-up questions about integration, storage and data flow.

### System context diagram

```mermaid
flowchart LR
  vehicle([Vehicles]) --> platform[Client platform]
  platform -->|vehicle log:<br/>stream and daily file| system[Vehicle analytics]
  system -->|driving history and<br/>trips, daily files| platform
  dealers[Client dealer list] --> system
  system --> owner([Vehicle owner])
  system --> operator([Operator])
  owner -.->|contacts| dealer([Authorized dealer])
```

### Container diagram

*This original diagram is shown in the main points above.*

### Data flow diagram

```mermaid
flowchart LR
  input[Batch or<br/>daily file] --> valid{Valid?}
  valid -->|no| refused[Counted and reported<br/>to the platform]
  valid -->|yes| status[(Latest status)]
  status --> condition[(Health conditions)]
  valid --> consent{driving_journey_status<br/>on?}
  consent -->|no| drop[Not stored]
  consent -->|yes| needed[Keep needed signals,<br/>convert units]
  needed --> readings[(Recent readings<br/>today and 2 days)]
  readings -->|day finished| files[/Day files<br/>up to 14 days/]
  readings --> trips[(Trips<br/>24 months)]
  files -->|late data| trips
  trips --> days[(Daily totals)]
  days --> results[/Result files<br/>for the client/]
  trips --> results
```

### Entity relationship diagram

```mermaid
erDiagram
  VEHICLE ||--o{ OWNERSHIP : "belongs to, for a period"
  VEHICLE ||--|| VEHICLE_STATUS : "latest values"
  VEHICLE ||--o{ READING : sends
  VEHICLE ||--o{ TRIP : makes
  VEHICLE ||--o{ HEALTH_CONDITION : has
  VEHICLE ||--o| WORK : "waits for"
  OWNERSHIP ||--o{ DAILY_TOTAL : "adds up"
  OWNERSHIP ||--o| LAST_SERVICE : has
  CUSTOMER ||--o{ OWNERSHIP : holds
  DAILY_TOTAL }o--|| RESULT_FILE : "written to"
  MODEL ||--o{ VEHICLE : describes
  DEALER {
    text city
  }
```

### Health conditions

```mermaid
stateDiagram-v2
  [*] --> Unknown
  Unknown --> Good: recent valid reading
  Unknown --> Open: warning
  Good --> Open: warning
  Open --> Good: cleared
  Good --> Unknown: too old or sensor fault
  Open --> OpenOld: too old or sensor fault
  OpenOld --> Good: cleared
  OpenOld --> Open: reported again
```
