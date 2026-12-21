# Research Portfolio Report

**Author:** Saputra Ari Wijaya  
**Research areas:** Data engineering, distributed systems, machine learning, and explainable AI

Two research papers, summarized for approximately five minutes of explanation each. The contributions below are written from the perspective of the research team because both papers are co-authored.

---

## Paper 1 — Comparative Performance Analysis of Big Data Processing Technologies

**Full title:** Comparative Performance Analysis of Data Processing Technologies: Google App Script and Distributed Frameworks for Varying Data Volumes  
**Co-author:** Erna Hikmawati  
**Source:** [big_data.pdf](big_data.pdf)  
**Domain:** Data engineering, batch processing, distributed computing, performance engineering

### 1. Main points

- **Objective:** Determine how data growth affects lightweight scripting compared with parallel data-processing frameworks, and identify where processing bottlenecks appear.
- **Experiment:** Compare Google Apps Script (GAS), Apache Spark, Apache Flink, and Dask on the same logical CSV batch workflow across six dataset sizes, from 10 to 1,000,000 records.
- **Finding:** GAS is competitive for small tasks but its runtime grows sharply; all three distributed-capable engines complete the largest tested workload.
- **Engineering insight:** At large volumes, writing data becomes a major bottleneck. Improving computation alone does not guarantee a faster end-to-end pipeline.

### 2. Problem the research addresses

- **Scalability:** Organizations often start with spreadsheet automation and scripts. As records increase, limited parallelism, execution quotas, and memory constraints can make the same workflow impractical.
- **Research gap:** Previous work reviewed in the paper mainly compares distributed frameworks against other distributed frameworks. That gives limited evidence about when organizations should migrate from accessible scripting tools to parallel engines.
- **Decision problem:** Selecting a processing engine requires measured evidence about workload size, runtime, overhead, and the location of bottlenecks, rather than a general claim that distributed processing is faster.

### 3. What I did

- Designed a comparative benchmark around synthetic, multi-file tabular CSV datasets containing numeric and string values.
- Tested six volume levels: 10, 100, 1,000, 10,000, 100,000, and 1,000,000 records.
- Compared four execution environments using ingestion, transformations (type casting, renaming, filtering), dataset joins, and CSV output.
- Measured read, process, write, and total execution times; the methodology reports averaging repeated runs.
- Analyzed scalability, initial scheduling overhead, execution failures, developer experience, and the shift toward output I/O bottlenecks.

### 4. My solutions and results

Instead of creating a new processing engine, we designed an **end-to-end empirical benchmark** to support technology selection.

```mermaid
flowchart LR
  A[Multi-file CSV datasets] --> B[Read / ingest]
  B --> C[Transform / filter / join]
  C --> D[Write CSV]
  D --> E[Compare stage and total runtimes]
```

Each technology runs the equivalent logical workflow at each data volume.

| Technology | 1,000 records | 10,000 records | 100,000 records | 1,000,000 records |
| --- | ---: | ---: | ---: | ---: |
| Google Apps Script | 0.49 s | 4.19 s | 47.90 s | Failed |
| Apache Spark | 0.53 s | 0.58 s | 1.25 s | 14.18 s |
| Apache Flink | 0.44 s | 0.52 s | 0.99 s | 9.64 s |
| Dask | 0.51 s | 0.55 s | 1.03 s | 5.76 s |

*Source: Table IV, p. 6.*

**Key knowledge and technology decisions**

- **Batch processing:** Process accumulated records in a bounded job. Separating ingestion, transformations, joins, and output exposes which phase limits throughput.
- **Google Apps Script:** A lightweight JavaScript automation baseline, chosen because teams can begin processing spreadsheet-oriented workloads without managing a computing cluster.
- **Apache Spark:** Uses DataFrames, execution plans (DAGs), partitioned computation, and parallel tasks. This represents general-purpose scalable batch analytics.
- **Apache Flink:** Uses a unified stream/batch model; bounded datasets can be processed as finite inputs. This allows assessing its batch capabilities, not its streaming latency.
- **Dask:** Builds task graphs over partitioned data and schedules Python-native computation, representing a migration option for existing Pandas-oriented workflows.
- **Lazy evaluation:** A transformation may initially construct an execution plan rather than compute results. Actions trigger execution; stage-level timings must be interpreted in light of materialization and possible recomputation.
- **I/O bottleneck:** Parallel computation cannot remove the cost of serializing and writing output to storage. The large-volume write phase suggests optimization opportunities such as parallel writes and columnar formats; these optimizations were not benchmarked.

**Interpretation:** At 100,000 records, GAS takes 47.9 seconds versus approximately one second for each parallel engine. At one million records, Dask is the fastest *in this experiment* (5.76 seconds), while GAS fails. At 1,000 records the four times are close, so migration is not automatically justified for small workloads.

### 5. Novelty

- **Cross-paradigm comparison:** Directly benchmarks a widely accessible scripting platform against three distributed-capable frameworks under one batch workflow.
- **Quantified performance cliff:** Demonstrates the transition from comparable small-workload runtimes to large differences and an observed execution failure as volume grows.
- **Stage-level engineering insight:** Goes beyond total runtime to connect scalability with processing overhead and output I/O limitations.
- **Contribution type:** An empirical benchmarking study, not a new distributed algorithm or a universal migration threshold. Its research-gap claim is based on the paper's reviewed literature, not an independently verified claim of priority.

**Limitations:** Synthetic CSV data; local single-machine framework experiments versus Google-managed GAS execution; resource parity and multi-node behavior are not established. The paper does not demonstrate cost savings or cluster scalability. Its stage-timing descriptions differ on when lazy actions are materialized, so total runtimes are the strongest comparison; a repeatable follow-up should explicitly control caching, recomputation, resource allocation, and repetitions. Table IV is more precise than the paper's broader claim of sub-second performance up to 100,000 records.

**Core takeaway:** Use workload measurements to select an engine; identify the actual bottleneck before optimizing the architecture.

---

## Paper 2 — Explainable Prediction of Diabetes Readmission

**Full title:** Patient-Grouped Validation and SHAP Stability for Explainable Prediction of Diabetes Readmission Within 30 Days  
**Co-author:** Putu Harry Gunawan  
**Source:** [analyses_diabetes.pdf](analyses_diabetes.pdf)  
**Domain:** Supervised machine learning, explainable AI, statistical validation, predictive modeling

### 1. Main points

- **Objective:** Evaluate whether a readmission-risk model performs reliably for previously unseen patients, how its predictions and explanations change under different evaluation choices, and how much it relies on information recorded late in a hospital stay.
- **Dataset:** Diabetes 130-US Hospitals (1999–2008); 99,343 eligible encounters from 69,990 patients, with 11,314 positive readmissions within 30 days (11.39% prevalence).
- **Models:** Logistic regression and XGBoost, with and without class weighting, evaluated using patient-grouped and random validation.
- **Finding:** Unweighted XGBoost achieved the best grouped AUPRC of 0.2321, versus a 0.1139 prevalence baseline. Class weighting improved recall at a fixed cutoff but not model ranking. Explanation ranks were consistent, yet restricting late-care predictors reduced performance.
- **Research insight:** A credible ML evaluation must address independence of records, prediction-time feature availability, ranking, probability quality, and explanation robustness together.

### 2. Problem the research addresses

- **Patient overlap:** One patient may have several hospital encounters. Random row-level splitting can expose the same person's records during training and testing, compromising evaluation on unseen individuals.
- **Class imbalance:** Only 11.39% of encounters are positive. Accuracy can be misleading, and increasing recall through weighting does not necessarily improve discrimination or probability estimates.
- **Prediction-time availability:** Final discharge disposition and length of stay are not available at admission. Using them for an admission-time prediction would be inappropriate. Other feature timestamps are unavailable, so actual temporal leakage cannot be established from the dataset.
- **Explainability:** A single SHAP chart does not show whether feature importance is stable across independent model fits or whether influential variables are available when predictions must be made.

### 3. What I did

- Prepared the eligible dataset by excluding death/hospice discharge codes, identifiers, highly missing or near-constant predictors; retained 34 predictors for the reference model.
- Implemented five-fold random and patient-grouped validation with training-only preprocessing, grouped inner tuning for the grouped XGBoost pipeline, and out-of-fold predictions.
- Compared regularized logistic regression with tuned XGBoost, using weighted and unweighted loss functions.
- Evaluated AUPRC, AUROC, Brier score, precision/recall at a 0.5 cutoff, and a fixed top-10% review workload.
- Performed 1,000 patient-cluster bootstrap repetitions for uncertainty, 1,000 patient-block label permutations, and a one-record-per-patient sensitivity analysis.
- Calculated exact TreeSHAP feature attributions on held-out folds and tested consistency across folds, class weights, and attribution aggregation methods.
- Refitted the model with progressively restricted feature sets to investigate hypothetical discharge-time versus admission-time prediction.

### 4. My solutions and results

We designed a **patient-aware, prediction-time-aware evaluation framework**, rather than developing a new ML algorithm.

```mermaid
flowchart TD
  A[Eligible encounters] --> B[Patient-grouped outer folds]
  B --> C[Training-only preprocessing and inner tuning]
  C --> D[Fit LR and XGBoost]
  D --> E[Held-out out-of-fold predictions]
  E --> F[Ranking / calibration / cutoff metrics]
  E --> G[TreeSHAP stability and sensitivity]
  E --> H[Patient-cluster bootstrap and permutations]
  B --> I[Refit restricted feature sets]
  I --> J[Compare prediction-time assumptions]
```

| Evaluation | Result | Meaning |
| --- | --- | --- |
| Unweighted grouped XGBoost | AUPRC 0.2321 (95% interval 0.2233–0.2409) | About 2.04 times positive prevalence; modest predictive discrimination |
| Random vs. grouped XGBoost | 0.2369 vs. 0.2321 | Grouping removed direct overlap (up to 6,853 shared patients in random folds, 0 grouped); both outer splitting and inner tuning changed |
| Class weighting at cutoff 0.5 | Recall 0.8% → 58.5%; precision 54.4% → 18.3% | More events caught at the cost of more false positives |
| Weighting and probability quality | AUPRC 0.232 → 0.229; Brier 0.096 → 0.220 | Ranking did not improve and probability error increased |
| SHAP stability | Across-fold Spearman 0.955; top-10 Jaccard 0.821 | Feature rankings were consistent, not necessarily causal or clinically valid |
| Patient-block permutation | p = 0.0010 | Fixed predictions showed association under the specified block-exchangeability test |
| Review workload | Top 10%: 2,735 events vs. 93 at cutoff 0.5 | Different decision rules retrieve different numbers of events, with different workloads |

*Sources: Tables II and IV, pp. 4–5; Section IV.*

**Prediction-time feature audit**

| Refitted feature set | Predictors | AUPRC |
| --- | ---: | ---: |
| Discharge-time reference | 34 | 0.2321 |
| Remove discharge disposition | 33 | 0.2072 |
| Also remove length of stay | 32 | 0.2056 |
| Admission-available approximation | 8 | 0.1945 |

*Source: Table III, p. 4.*

Removing discharge disposition reduces AUPRC by 0.0249 (10.7% relative). It also ranked second in every reference SHAP fit; previous inpatient visits ranked first. These results demonstrate dependence on late-care information, not causality or proof that temporal leakage occurred.

**Key knowledge and technology decisions**

- **Patient-grouped validation:** Keeps all encounters from each patient together, which tests generalization to unseen patients. Inner grouped tuning and training-only transformations protect the outer evaluation fold from model-selection leakage.
- **Logistic regression:** An interpretable linear-logit baseline to assess whether a more complex nonlinear model provides useful improvement.
- **XGBoost:** Gradient-boosted decision trees capture nonlinear patterns and feature interactions through additive trees; native exact TreeSHAP supports detailed attribution analysis.
- **AUPRC (average precision):** Measures positive-class retrieval across thresholds; the prevalence baseline provides context for imbalanced datasets. AUROC measures ranking across both classes.
- **Class weighting and Brier score:** Weighting changes the training loss and can move predictions across a cutoff. Brier score measures mean squared probability error, so higher recall alone does not imply better risk estimates.
- **TreeSHAP and rank stability:** Attribute a tree prediction to input features, then compare aggregated feature ranks using Spearman, Kendall, and Jaccard agreement to assess consistency across fits.
- **Cluster bootstrap and block permutation:** Preserve patient-level dependence rather than treating repeated encounters as independent. The bootstrap intervals condition on fixed out-of-fold predictions; permutations do not refit models.
- **Tools:** Python, scikit-learn 1.7.2 for splitting, preprocessing, modeling and metrics; XGBoost 3.2.0 for boosted-tree fitting and exact native TreeSHAP.

### 5. Novelty

- **Integrated methodological audit:** Examines patient-grouped validation, class-weighting trade-offs, feature timing, SHAP stability, and sensitivity to repeated patient encounters within one study.
- **Prediction-time ablation:** Quantifies the loss of ranking performance as completed-encounter information is removed, using matched outer partitions and retraining rather than simply hiding features from a fitted model.
- **Cross-checking explanations:** Combines stable SHAP rankings with measured performance changes after feature removal, identifying model reliance that deserves further investigation.
- **Operational evaluation:** Distinguishes fixed probability cutoffs from fixed review workloads and evaluates discrimination separately from probability quality.
- **Contribution type:** A methodological benchmark that combines established algorithms and validation methods; neither a novel ML algorithm nor a clinically validated risk system.

**Limitations:** Historical data, no verified feature-entry timestamps or encounter chronology, no external hospital or temporal evaluation, and no prospective deployment. The eight-feature model is an admission-time approximation, not verified admission-time availability. Selecting the lowest encounter ID for sensitivity analysis does not establish the patient's first admission. Stable SHAP findings do not establish causal or clinical importance.

**Core takeaway:** A higher model score is not sufficient. The evaluation must match the intended users, available information, decision rules, and deployment context.

---

## Combined research contribution

| Dimension | Big data paper | Diabetes ML paper |
| --- | --- | --- |
| Research problem | When and why processing performance degrades as data scales | Whether predictive performance and explanations survive more realistic evaluation assumptions |
| Solution | End-to-end comparative benchmark | Patient-aware ML evaluation and prediction-time audit |
| Main novelty | Measuring the performance cliff between scripting and parallel engines | Integrating leakage-aware validation, feature ablation, and explanation stability |
| Evidence | GAS 47.9 s at 100k; Dask 5.76 s at 1M | Grouped AUPRC 0.2321; SHAP rank correlation 0.955; admission approximation 0.1945 |
| Engineering connection | Pipeline performance, architecture selection, bottleneck analysis | Data quality, ML experimentation, model risk and explainability |

**Overall research approach:** Define the problem, formulate a measurable comparison, design an experiment, evaluate evidence, investigate trade-offs, and report limitations. Both studies use established technologies to produce evidence for better engineering decisions.

**Attribution and scope:** The source papers list co-authors but do not specify individual contribution roles. The “What I did” and “My solutions” sections describe documented team research activities; confirm personal ownership before presenting them as individual accomplishments. This report summarizes the supplied papers; no original experiments were rerun and no new literature review was conducted.
