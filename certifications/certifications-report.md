# Certifications Portfolio Report

**Name:** Saputra Ari Wijaya  
**Domains:** Backend engineering, algorithms, databases, data engineering, artificial intelligence, and application security  
**Scope:** Eight PDF files: seven readable credential or exam records and one unreadable Java document.

## 1. Main points

- **Backend engineering:** Demonstrated programming fundamentals and intermediate Go skills through HackerRank skill assessments, supported by algorithmic problem solving and SQL knowledge.
- **Artificial intelligence:** Passed Microsoft Azure AI Fundamentals (AI-900) with **964/1,000**, compared with the required score of 700. Achieved 100% in machine learning, natural language processing, and generative AI.
- **Data engineering:** Completed IBM's Big Data 101 course, establishing foundations in large-scale data processing and analytics.
- **Cybersecurity:** Earned INE's Web Application Penetration Tester (eWPT) certification, demonstrating a foundation in assessing web application security.
- **Overall value:** These achievements connect software implementation, data processing, AI workloads, and security assessment. They complement project experience rather than establish production experience on their own.

## 2. What I did

| Credential or assessment | Issuer | Date | Achievement |
| --- | --- | --- | --- |
| SQL (Basic) | HackerRank | 9 Feb 2023 | Passed skill certification test |
| Problem Solving (Basic) | HackerRank | 27 Sep 2023 | Passed skill certification test |
| Go (Basic) | HackerRank | 24 Feb 2026 | Passed skill certification test |
| Go (Intermediate) | HackerRank | 24 Feb 2026 | Passed skill certification test |
| AI-900: Microsoft Azure AI Fundamentals | Microsoft / Certiport | 2 Mar 2026 | Passed exam: 964/1,000 |
| Big Data 101 (BD0101EN) | Cognitive Class / IBM | 27 Sep 2026 | Completed course with a passing grade |
| Web Application Penetration Tester (eWPT) | INE | 15 Oct 2026 | Certification awarded |
| Java (Basic) | HackerRank (suggested by filename/folder) | Unverified | PDF renders blank; completion cannot be confirmed |

### Microsoft AI-900 performance

| Exam knowledge area | Section score |
| --- | ---: |
| AI workloads and considerations | 93% |
| Fundamental principles of machine learning on Azure | 100% |
| Computer vision workloads on Azure | 91% |
| Natural language processing (NLP) workloads on Azure | 100% |
| Generative AI workloads on Azure | 100% |

**Overall score: 964/1,000 (Pass).** The score report confirms exam completion; it is not itself a separately issued Microsoft credential certificate.

## 3. Knowledge I gained

The following summarizes the technical knowledge associated with each credential. The AI-900 topic areas are explicitly documented in the score report; examples for other credentials explain the relevant concepts, not exact exam questions or independently verified project activities.

### 3.1 Backend engineering — Go (Basic & Intermediate)

**Main point:** Progress from language fundamentals toward writing structured, maintainable backend logic.

- **Static typing and control flow:** Types, conditions, loops, and functions make data handling and program behavior explicit.
- **Data structures:** Arrays, slices, maps, and structs organize collections and model entities such as transactions, users, or API responses.
- **Abstraction:** Methods and interfaces allow components to depend on behavior rather than a specific implementation, supporting modular design and testability.
- **Error handling:** Explicit error values allow failure paths to be handled, propagated, or logged instead of silently ignored.
- **Concurrency concepts:** Goroutines and channels allow independent work to run concurrently and coordinate communication. This is useful for concurrent request handling or background processing, provided shared state and cancellation are managed correctly.

**Engineering application:** Use Go to implement backend APIs, data-processing workers, or concurrent services with clear contracts, predictable error handling, and separated responsibilities. The certificates establish basic/intermediate language skills, not measured service performance.

### 3.2 Algorithms — Problem Solving (Basic)

**Main point:** Translate a problem statement into a correct computational procedure.

- **Problem decomposition:** Break a complex requirement into inputs, expected outputs, constraints, and smaller operations.
- **Algorithms:** Apply techniques such as iteration, searching, sorting, and counting to manipulate data systematically.
- **Data structures:** Choose collections based on required operations, such as a hash map for keyed lookup and a list for ordered traversal.
- **Complexity:** Analyze how execution time and memory requirements grow with input size; for example, a single pass is generally O(n), whereas comparing every pair is O(n²).
- **Correctness:** Consider boundary cases such as empty input, duplicates, and invalid values.

**Engineering application:** Choose appropriate algorithms for business rules, data transformations, lookup operations, and performance-sensitive code.

### 3.3 Relational databases — SQL (Basic)

**Main point:** Retrieve and summarize structured data stored in relational databases.

- **Data retrieval:** SELECT and WHERE identify required columns and filter rows according to business criteria.
- **Ordering and aggregation:** ORDER BY, COUNT, SUM, AVG, and GROUP BY support analytical summaries and reporting.
- **Relational concepts:** Tables, keys, and relationships represent structured business entities. JOIN operations combine related records using those relationships.
- **Query reasoning:** Understand what data a query returns, how filters affect results, and why duplicate rows or NULL values matter.

**Engineering application:** Translate business questions into database queries; for example, summarize transactions by customer or calculate daily activity. Query optimization, indexing, and transactions are further areas to develop beyond basic SQL assessment.

### 3.4 Artificial intelligence — Microsoft Azure AI Fundamentals

**Main point:** Understand AI workload types and select appropriate AI approaches and cloud capabilities for a business problem.

- **AI workloads and responsible AI:** Identify tasks appropriate for AI and consider fairness, reliability, privacy, transparency, and accountability.
- **Machine learning:** Supervised learning uses labeled examples (classification or regression); unsupervised learning identifies structure in unlabeled data (clustering). Training and evaluation are separate to assess generalization.
- **Computer vision:** Classification assigns image labels; object detection locates objects; OCR extracts text from images and documents.
- **Natural language processing:** Extract meaning from written language through tasks such as sentiment analysis, entity recognition, and language classification.
- **Generative AI:** Models generate new content based on learned patterns and prompts. Outputs need evaluation for accuracy, safety, and consistency.
- **Azure AI:** Understand managed AI and machine learning capabilities as deployment options when integrating AI into applications.

**Engineering application:** Identify whether a use case needs predictions, document extraction, language understanding, or content generation; choose an appropriate workload and define quality criteria before integration.

### 3.5 Data engineering — IBM Big Data 101

**Main point:** Understand why large, fast, and diverse datasets require different processing and storage approaches from conventional small-data workflows.

- **Big data characteristics:** Volume (amount), velocity (arrival rate), variety (formats), veracity (quality), and value (useful outcomes) frame data-system requirements.
- **Distributed computing:** Partition data and distribute work so multiple resources can process portions of a workload; coordination, communication, and failures introduce trade-offs.
- **Batch vs. streaming:** Batch processing operates on bounded datasets, while stream processing handles continuously arriving events.
- **Data pipelines:** Ingest, clean, transform, store, and serve data to downstream consumers.
- **Scalable data ecosystems:** Distributed storage and frameworks such as Hadoop/MapReduce illustrate how large workloads can be partitioned and processed; the course certificate alone does not establish hands-on mastery of any particular framework.

**Engineering application:** Determine appropriate data-processing patterns based on volume, arrival rate, latency requirements, data quality, and available infrastructure.

### 3.6 Cybersecurity — INE eWPT

**Main point:** Understand web application security from the perspective of authorized vulnerability assessment and remediation.

- **Web architecture:** HTTP requests, responses, headers, cookies, sessions, APIs, and access-control boundaries determine how an application communicates and enforces trust.
- **Security assessment workflow:** Define scope, understand the application, identify potential vulnerabilities, validate findings safely, document risk, and recommend remediation.
- **Application vulnerabilities:** Input-validation failures, injection, cross-site scripting, authentication weaknesses, and broken access control can expose data or permit unauthorized behavior.
- **Secure development:** Parameterized queries, contextual output encoding, server-side authorization, session protections, and least privilege address common weaknesses.
- **Security reporting:** Explain the affected component, reproducibility, business impact, and corrective action so engineering teams can prioritize and verify fixes.

**Engineering application:** Integrate security thinking into backend API design, authentication, authorization, validation, and software testing. Perform assessments only in authorized environments.

### 3.7 Java (Basic) — unverified document

The folder contains a Java Basic certificate filename but its PDF page is blank. Java fundamentals such as types, control flow, classes, objects, and encapsulation are relevant to backend engineering, but I cannot attribute them to a verified certificate on the basis of this file. Replace the PDF with a readable certificate before listing the achievement as confirmed.

## 4. Combined engineering knowledge

| Domain | Knowledge supported by the records | Practical relevance |
| --- | --- | --- |
| Backend | Go, structured programming, algorithmic problem solving | Implement business logic, APIs, and processing services |
| Databases | Basic relational querying and aggregation | Retrieve application data and support reporting |
| Data engineering | Big data fundamentals and processing patterns | Design pipelines and reason about scalability |
| AI | ML principles, vision, NLP, generative AI, Azure AI workloads | Select and integrate AI capabilities for business problems |
| Cybersecurity | Web application security assessment | Identify risks, improve secure design, and communicate findings |

**Key takeaway:** My certification portfolio combines building software, reasoning about data, applying AI concepts, and understanding security risks. It provides a cross-domain foundation for backend engineering, data engineering, and AI-enabled systems. The projects and research in my portfolio can provide separate evidence of practical implementation.

## 5. Source records

- [Go (Basic)](hackrank/golang_basic%20certificate-2.pdf)
- [Go (Intermediate)](hackrank/golang_intermediate%20certificate-2.pdf)
- [Problem Solving (Basic)](hackrank/problem_solving_basic%20certificate-2.pdf)
- [SQL (Basic)](hackrank/sql_basic%20certificate-1.pdf)
- [Microsoft AI-900 exam score report](AI/AI_Microsoft.pdf)
- [IBM Big Data 101 course certificate](AI/IBM%20BD0101EN%20Certificate%20_%20Cognitive%20Class.pdf)
- [INE eWPT certificate](cyber/Cyber_INE.pdf)
- [Java (Basic) file — unreadable](hackrank/java_basic%20certificate-1.pdf)

*Evidence boundary: Based on the supplied local PDFs, not live verification with the issuing organizations. The explanatory concepts contextualize the credentials; no unrecorded exam results, practical projects, or production performance are claimed.*
