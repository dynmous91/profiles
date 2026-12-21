"""Generate an offline-readable snapshot and catalog of neighboring portfolio files."""
import json
import re
from pathlib import Path
from urllib.parse import quote
root = Path(__file__).resolve().parent.parent
out = root / "websites" / "reports.js"
categories = {"profiles": "Profiles", "projects": "Projects", "paper": "Research", "certifications": "Certifications"}
identities = {"journey-report": "journey", "research-report": "research", "certifications-report": "certifications", "market-data": "market", "vehicle-analytics": "vehicle", "ai-food-creative": "food", "deployments-experiments": "deployment"}
names = {
    "CV Saputra Ari Wijaya - Senior Backend Engineer Data & AI": "Professional CV — Saputra Ari Wijaya",
    "big_data": "Distributed Data Processing — Research Paper",
    "analyses_diabetes": "Diabetes Readmission & Explainable AI — Research Paper",
    "AI_Microsoft": "Microsoft AI-900 — Exam Score Report",
    "IBM BD0101EN Certificate _ Cognitive Class": "IBM Big Data 101 — Course Certificate",
    "Cyber_INE": "INE eWPT — Certificate",
    "golang_basic certificate-2": "Go (Basic) — HackerRank",
    "golang_intermediate certificate-2": "Go (Intermediate) — HackerRank",
    "java_basic certificate-1": "Java (Basic) — Unverified / blank PDF",
    "problem_solving_basic certificate-2": "Problem Solving (Basic) — HackerRank",
    "sql_basic certificate-1": "SQL (Basic) — HackerRank",
}
docs, reports = [], {}
for folder, category in categories.items():
    for path in sorted((root / folder).rglob("*")):
        if not path.is_file() or path.suffix.lower() not in {".md", ".pdf"}:
            continue
        href = "../" + quote(path.relative_to(root).as_posix())
        report_id = identities.get(path.stem) if path.suffix.lower() == ".md" else None
        title = names.get(path.stem, path.stem.replace("-", " ").title())
        if report_id:
            source = path.read_text(encoding="utf-8")
            # Mermaid treats a literal semicolon as a statement delimiter in sequence messages.
            if report_id == "deployment":
                source = source.replace("Record success; retain A for rollback", "Record success, retain A for rollback")
            title = next((line.lstrip("# ").strip() for line in source.splitlines() if line.startswith("# ")), title)
            reports[report_id] = {"title": title, "href": href, "markdown": source}
        docs.append({"title": title, "category": category, "type": path.suffix[1:].upper(), "href": href, "report": report_id})
# Read each paper independently while retaining the combined report in the library.
research = reports["research"]
sections = re.split(r"(?m)(?=^## (?:Paper [12] —|Combined research contribution))", research["markdown"])
paper_ids = {
    "1": ("research-big-data", "../paper/big_data.pdf"),
    "2": ("research-diabetes", "../paper/analyses_diabetes.pdf"),
}
for section in sections:
    match = re.match(r"## Paper ([12]) — (.+)", section)
    if not match:
        continue
    report_id, pdf = paper_ids[match.group(1)]
    reports[report_id] = {
        "title": match.group(2),
        "href": research["href"],
        "originalHref": pdf,
        "originalLabel": "Open original paper (PDF) ↗",
        "markdown": section[match.end():].strip().removesuffix("---").strip() + "\n\n**Attribution:** This is co-authored research. Described activities reflect documented team contributions; individual ownership is not specified. The original experiments were not rerun for this summary.",
    }
assert all(report_id in reports for report_id, _ in paper_ids.values()), "Missing research section"
out.write_text("window.PORTFOLIO_DATA = " + json.dumps({"documents": docs, "reports": reports}, ensure_ascii=False).replace("</", "<\\/") + ";\n", encoding="utf-8")
print(f"Indexed {len(docs)} documents and {len(reports)} readable reports.")
