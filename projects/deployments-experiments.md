# Shared Deployment and Observability Platform

**Repository:** [deployments-experience](https://github.com/dynmous91/deployments-experience.git)  
**Domain:** DevOps, SRE, backend operations, data/AI system operations  
**Status:** All three application integrations deployed locally; no production hosting or operational on-call.

## Main points

### Operational requirements and analysis

- **Problem:** application code alone cannot guarantee reliable release, visibility or recovery.
- **Scope:** reusable infrastructure for Market Data, Vehicle Analytics and Local AI, with versioned release checks, rollback, dashboards, logs, alerts and verified backups.
- **Constraints:** one local Mac; distinct application stores; GPU model servers run natively. Docker VM does not expose all macOS host metrics.
- **Principle:** started container ≠ healthy release; backup file ≠ proven recoverability.

### Architecture and process

```mermaid
flowchart LR
  customer([Customer]) --> service
  exchanges([Exchanges]) --> service
  subgraph project [market-data]
    service[Service] --> postgres[(PostgreSQL)]
    exporter[postgres-exporter] --> postgres
    backup[backup.sh] --> postgres
    service --> files[/Log files/]
    deploy[deploy.sh] --> record[/Deployment record/]
  end
  subgraph shared [Shared monitoring]
    prometheus[Prometheus] --> alertmanager[Alertmanager]
    alloy[Alloy] --> loki[(Loki)]
    grafana[Grafana] --> prometheus
    grafana --> loki
    blackbox[blackbox]
    node[node-exporter]
    host[host_metrics.py]
  end
  prometheus -->|measures| service
  prometheus -->|measures| exporter
  prometheus --> blackbox -->|opens pages| service
  prometheus --> node -->|reads results| backup
  prometheus --> host
  alloy -->|reads| files
  alloy -->|reads| record
  alertmanager -.->|if an address is set| oncall([On call])
```

*Original shared infrastructure diagram using Market Data as the reference integration.*

- **Deploy:** build/select image → preserve previous version → compatible migrations → start replacement → functional/dependency checks → record success or return to previous image.
- **Monitor:** Prometheus scrapes service, database, model and host metrics; blackbox probes measure endpoint availability.
- **Investigate:** Alloy collects structured files → Loki; Grafana shows metrics/logs, release versions and project-specific dashboards.
- **Alert:** Prometheus evaluates rules; Alertmanager routes notifications with runbook context (real recipients still unconfigured).
- **Recover:** backup database/files → restore to isolated database → compare fingerprints; track recovery result and duration.

### Knowledge and technology decisions

- **Compose vs. Kubernetes:** single-host workload needs networks, volumes and dependency order; cluster scheduling is not required.
- **Readiness/liveness:** process health differs from ability to serve valid business responses. Release verification checks functional behavior.
- **Observability:** numeric metrics quantify symptoms; event logs, request/job IDs and release metadata support cause investigation.
- **IaC and CI/CD:** versioned configuration and reproducible checks; hosted workflow depends on build-version metadata.
- **MLOps/data ops:** track AI tokens/latency/fallback, catalog freshness, stream gaps, worker progress, database and backup health.
- **Disaster recovery:** verified restore is stronger evidence than backup existence; production RPO/RTO and off-site recovery remain open.

### Verification and results

| Project | Local evidence | Limitation |
| --- | --- | --- |
| Market Data | 10/10 scrape targets up; 2.2 MB restore/compare in 2 s | Not uptime/RTO |
| Vehicle Analytics | Rollback 8 s; automatic return 48 s; 19 MB restore in 60 s | No populated day-file restore |
| AI Food Creative | All scrape targets up; backup restore/compare verified | No previous image to test rollback |
| Hosted CI/CD | Market Data workflow failed | Version metadata blocker |

**Conclusion:** shared local deployment and monitoring integrate three domains. Production requires hosted CI remediation, TLS, real alert recipients, remote encrypted backup and server validation.

---

## Technical reference

Detailed requirements, concepts, selection rationales, evidence and additional diagrams for deeper study.

## 1. Requirements and analysis

- Repeatable environments, reproducible application images, schema migration, functional readiness verification and rollback.
- Explain failures with service, database, machine, pipeline and model telemetry.
- Maintain release metadata and searchable structured logs, actionable alerts and operator runbooks.
- Preserve data through backups, retention and restoration verified by content checks.
- Compose was chosen for one-host workloads rather than premature orchestration. Monitoring is read-only and independent of app execution. A native host collector covers Mac metrics not visible inside Docker.

## 2. Architecture and operational workflow

1. **Release:** build or select a versioned image, keep the previous image, start dependencies and run schema/catalog preparation before replacement where applicable.
2. **Validate:** check app-specific endpoints and data dependencies, retain release metadata and recover previous images where supported.
3. **Collect:** Prometheus scrapes application/exporter/model metrics, host information and external blackbox probes. Alloy sends file-based structured logs to Loki.
4. **Observe:** Grafana shows application-specific dashboards, deployment state, system/container resources and logs. Alertmanager links alert conditions to runbooks.
5. **Recover:** backup scripts produce database copies (vehicle also includes day files), restore into an isolated database and compare content. Metrics expose backup and restore status.

**Illustrative failure:** a replacement Market Data container starts but fails the market endpoint or database check. Deployment rejects it, starts the previous image and records the outcome. Backward-compatible migrations are necessary; this is not arbitrary database rollback or zero-downtime deployment.

## 3. Engineering across domains

| Domain | Implementation |
| --- | --- |
| Backend operations | Readiness/liveness, dependency checks, version metadata, traceable release actions, isolated database roles and bounded single-host deployment. |
| Data engineering operations | Monitor ingestion/recording gaps, pipeline/catalog freshness, worker progress and database health; verify stored-data restoration. |
| AI/MLOps | Separate native llama.cpp GPU inference from containerized service/pipeline; monitor AI latency, tokens, outcomes, usage and probes in dedicated dashboards. |
| DevOps/SRE | Shared Compose infrastructure, project-level scripts, dashboards/alerts-as-code, Prometheus, Grafana, Loki, Alloy, Alertmanager, blackbox and host exporters. |
| Security | Loopback/private demo endpoints, scoped database accounts and read-only telemetry; real secret management, TLS and remote isolation still needed. |

## 4. Verification and results

| Integration | Observed evidence | Qualification |
| --- | --- | --- |
| Market Data | 10/10 Prometheus targets up; 2.2 MB backup restored and compared in 2 s | 20 Dec local benchmark; not uptime or RTO |
| Vehicle Analytics | Successful deployment, manual rollback 8 s and forward 15 s; unhealthy release automatically returned in 48 s | 21 Dec local evidence |
| Vehicle Analytics backup | 19 MB restored and equal in 60 s | Day-file portion empty, so full historical-file recovery unproven |
| Vehicle Analytics telemetry | 33 alert rules checked; 638 deployed trips matched simulator | Synthetic data |
| AI Food Creative | Local containers, all targets up including llama.cpp, backup restored and compared | Demonstration; rollback not yet exercised due to no previous version |
| Hosted CI/CD | Market Data workflow failed due to missing version metadata | Full hosted pipeline not verified |

**Engineering conclusion:** operational tooling is reusable across streaming, telemetry and AI architectures; recovery is tested rather than inferred from backup existence. Local deployment is not equivalent to production resilience. Alert recipients, scheduled backups/pipelines, encrypted off-site copies, independent monitoring, Linux/server testing and defined recovery objectives remain open. AI quality remains a separate application concern.

## 5. Engineering trade-offs and open questions

- **Why use Compose instead of Kubernetes?** The initial workload is single-host; lower operational complexity is appropriate until evidence requires clustering.
- **What distinguishes observability from monitoring?** Metrics report behavior; structured logs, request/job IDs and release metadata help investigate causes.
- **How would you release to production?** Fix hosted CI, define resource/availability targets and RPO/RTO, secure secrets/TLS, establish remote backups, on-call alerts and load/endurance tests.

## 6. Concepts, technologies and tools applied

Definitions explain the underlying engineering knowledge. Selection rationales specify the requirement/workload, mechanism, trade-off and observed evidence where available. Measured results describe the complete tested implementation; they do not establish that one technology alone caused the result. Untested alternatives are not presented as inferior.

### Concepts and knowledge

| Concept | Meaning / intuition | How it is applied |
| --- | --- | --- |
| Containerization and environment reproducibility | Containers package an application and its dependencies into reproducible isolated processes. Images describe runtime content; persistent volumes retain data independently of container replacement. | Versioned images and project-scoped Compose definitions keep dependencies and runtime configuration repeatable. |
| CI/CD and release engineering | Continuous integration automatically checks changes; continuous delivery makes verified versions releasable, while continuous deployment automatically releases them. Release engineering governs artifact versions, verification and rollback. | Configuration checks, image/version metadata, migrations, deployment verification and previous-image rollback; GitHub pipeline still needs remediation. |
| Infrastructure and observability as code | Infrastructure as code defines environments in versioned files. Observability as code similarly makes telemetry collection, dashboards and alerts reproducible and reviewable. | Compose files, dashboard JSON, scrape targets, alert rules and runbooks are maintained as versioned configuration. |
| Readiness vs. liveness | Liveness asks whether a process is functioning enough to remain running. Readiness asks whether it can safely serve requests; functional release checks validate meaningful behavior beyond process status. | Check actual application responses and dependency health rather than treating a started container as a successful release. |
| Observability and telemetry | Telemetry is emitted operational data such as metrics, logs and traces. Observability is the ability to infer internal system behavior from those signals; this implementation emphasizes metrics and correlated logs, not full distributed tracing. | Counters/rates, latency distributions, resource metrics, structured logs and request/job/release metadata support diagnosis. |
| SRE and alert management | Site reliability engineering applies software engineering to operational reliability. Alert management turns actionable abnormal conditions into notifications and runbook-guided response; service objectives should be measurable. | Alert conditions link to operational runbooks; external notification, escalation and ownership remain open. |
| Backup, restore and disaster recovery | Backups copy persistent data; restores reconstruct data from those copies. Disaster recovery addresses broader failures. RPO is tolerated data loss in time; RTO is the recovery-time objective. | Restore in an isolated database, compare fingerprints and measure duration; production RPO/RTO and off-site recovery remain undefined. |
| Least privilege and operational isolation | Least privilege grants only necessary permissions. Operational isolation separates access and failure domains so monitoring and supporting services do not require unrestricted production control. | Scoped database accounts, read-only monitoring and private endpoints; production TLS and secrets management remain open. |
| MLOps and resource isolation | MLOps manages model deployment, evaluation and runtime visibility. Resource isolation separates inference work from application/data services and permits independent diagnosis of bottlenecks. | Native GPU inference remains outside containers, while apps, gateways and data services are independently monitored. |

### Technologies

| Technology | Usage | Why it fits this project |
| --- | --- | --- |
| Docker, Docker Compose | Images, isolated networks, service dependencies and persistent volumes on one host. | The three applications have independently deployable service groups but share one Mac and monitoring stack. Compose defines networks, persistent volumes, dependency order and per-project configuration; there is no multi-node failover requirement in this experiment. Kubernetes would add cluster scheduling/control-plane concerns not justified by this scope; it was not benchmarked. |
| PostgreSQL | Durable application state; project-specific backup, recovery and exporter integration. | All three application data stores already use PostgreSQL, enabling project-specific role configuration, an exporter and database-native backup/restore tooling. No new database is introduced purely for operations; restoring database data alone does not prove recovery of Vehicle Analytics day files. |
| Shell, Python | Deployment automation, health checks, backup orchestration, host collector and dashboard generation. | Deployment consists largely of sequencing Docker, migration, health-check and backup commands, so shell orchestrates those with exit statuses. Python is used for host/process telemetry and generated dashboard JSON, where structured data transformations are preferable to shell text manipulation. Neither language is selected based on a CPU benchmark. |
| Prometheus exposition format, JSON logs, JSONL | Machine-readable service metrics, diagnostic events and deployment history. | Prometheus metrics expose numeric counters, gauges and latency distributions for alerting; JSON records diagnostic events with request/job IDs, and JSONL appends one deployment outcome per line. This separation supports queries such as p95 latency over time and investigation of a specific failed release without mixing raw logs into metric labels. |
| YAML, JSON, Dockerfile | Declarative configuration, alert rules, dashboards and image build definitions. | Three project-specific configurations must be recreated after environment changes. Compose YAML, dashboard JSON, rules and Dockerfiles are diffable and can be checked in CI; unlike manual dashboard edits, provisioned files survive Grafana replacement. Config validity still requires rule/integration tests. |

### Tools and engineering workflow

| Tool | Usage | Why it fits the workflow |
| --- | --- | --- |
| Git, GitHub Actions | Version control, CI and image/release workflows; complete hosted pipeline not yet passing. | The deployment pipeline depends on version metadata linking application images to source revisions. Git/GitHub Actions can build, check and publish artifacts on repository changes; the Market Data hosted workflow failed on missing metadata, demonstrating this dependency. CI/CD is configured but not proven end-to-end. |
| Docker CLI / Compose | Local builds, service lifecycle, dependency startup, log inspection and rollback. | The release process retains the prior image, runs compatible migrations and verifies actual endpoints before recording success. Docker CLI/Compose can replace services without deleting persistent volumes; Vehicle rollback took 8 s, automatic return from a bad build 48 s locally. This is not zero-downtime or arbitrary schema rollback. |
| Prometheus, promtool | Metric collection, aggregation, alert rules and configuration/rule tests. | Each project needs availability, error, latency and data-pipeline indicators. Prometheus collects these via pull-based endpoints and rules; promtool can test alert expressions without waiting for real failures. Vehicle deployment documents 33 rules checked, not 33 verified production incidents. |
| Grafana | Project, infrastructure, pipeline and LLM dashboards. | Operators must compare running version, host pressure, database behavior, pipeline backlog and LLM inference metrics. Provisioned Grafana dashboards display Prometheus metrics and Loki log views by project; a dashboard is an investigation interface, not proof that all targets are met. |
| Loki, Grafana Alloy | Centralized file-based log ingestion and search. | Each app writes structured files with request/job/version metadata. Alloy tails files without access to the Docker socket; Loki provides log retrieval keyed by project/event identifiers and timestamps. This reduces collector privileges, not application log volume or storage cost by itself. |
| Alertmanager | Alert lifecycle and webhook routing; real recipient configuration pending. | Alert evaluation is performed by Prometheus; Alertmanager handles grouping and notification routing, allowing shared routing configuration across three applications. A test webhook was verified, but production receivers, escalation policy and alert response time are not established. |
| Blackbox exporter, node-exporter, postgres-exporter, Python host collector | Endpoint availability, host/container resource usage, database metrics and backup/deployment evidence. | An exporter inside Docker cannot observe the whole macOS host; the Python host collector measures Mac processes/memory/swap separately. Blackbox checks externally visible endpoint behavior, postgres-exporter measures database state and node-exporter exposes resource/backup/deployment metrics. Together they help distinguish host, application, DB and probe failures. |
| PostgreSQL backup/restore utilities | Restore databases and compare content to validate actual recoverability. | Backup files can exist yet be unreadable or incomplete. Restoring into an empty database and comparing content fingerprints verifies the tested copy. Market Data restored 2.2 MB in 2 s; Vehicle restored 19 MB in 60 s but day-file data was empty. Neither result establishes a production RTO or off-site recovery. |

**Evidence:** [Shared README](../../experiments/deployments-experiments/README.md) · [Shared runbook](../../experiments/deployments-experiments/docs/OPERATIONS.md) · [Market Data deployment](../../experiments/deployments-experiments/market-data/README.md) · [Vehicle deployment](../../experiments/deployments-experiments/vehicle-analytics/README.md) · [AI deployment](../../experiments/deployments-experiments/ai-food-creative/README.md)

## Architecture illustrations

### Original shared infrastructure diagram (Market Data reference)

*This original diagram is shown in the main points above.*

### Original Vehicle Analytics deployment diagram

```mermaid
flowchart LR
  platform([Platform or demo/cars.py]) -->|8101 batches| server
  owner([Owner]) -->|8100 page, API, live stream| server
  subgraph project [vehicle-analytics]
    init[vehicle-init<br/>schema, catalog] --> db
    server[vehicle-server] --> db[(vehicle-postgres)]
    worker[vehicle-worker] --> db
    worker --> volume[/vehicle-data<br/>files, day files, logs/]
    server --> volume
    exporter[vehicle-postgres-exporter] --> db
    server -->|start, stop| simulator[vehicle-simulator<br/>demo cars]
    simulator -->|8101 batches| server
    deploy[deploy.sh] --> record[/deployments.jsonl<br/>deployments.prom/]
    backup[backup.sh] --> copies[/backups/, backup.prom/]
  end
  subgraph shared [Shared monitoring]
    prometheus[Prometheus] --> grafana[Grafana]
    loki[(Loki)] --> grafana
    alloy[Alloy] --> loki
    blackbox[blackbox]
    node[node-exporter]
  end
  prometheus -->|8102, 8103 metrics| server
  prometheus --> worker
  prometheus --> exporter
  prometheus -->|8104 metrics| simulator
  prometheus --> blackbox -->|opens the page| server
  prometheus --> node -->|reads| record
  node --> copies
  alloy -->|reads log files| volume
  alloy --> record
```

### Deployment and rollback sequence (derived from Market Data deployment script)

```mermaid
sequenceDiagram
    actor O as Operator
    participant S as Deployment script
    participant D as PostgreSQL
    participant A as Docker service
    participant R as Release record
    O->>S: Deploy image version B
    S->>A: Keep currently running image A
    S->>D: Start database and run compatible migrations
    S->>A: Start image B
    S->>A: Check web page, market snapshot and DB metric
    alt All checks succeed
        A-->>S: Valid responses
        S->>R: Record success; retain A for rollback
    else B is unhealthy
        S->>A: Start image A again
        S->>R: Record returned/failed deployment
    end
```
