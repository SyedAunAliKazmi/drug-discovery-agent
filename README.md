# 🧪 Multi-Agent Drug Discovery Assistant

<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=for-the-badge&logo=vercel)](https://vercel.com/)
[![Gemini](https://img.shields.io/badge/LLM-Gemini_2.0_Flash-4285F4?style=for-the-badge&logo=google)](https://aistudio.google.com/)
[![Node.js](https://img.shields.io/badge/Node.js-20_LTS-339933?style=for-the-badge&logo=nodedotjs)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)
[![APIs](https://img.shields.io/badge/APIs-100%25_Free-teal?style=for-the-badge)](#free-api-stack)

**A five-agent AI pipeline that automates early-stage pharmaceutical drug discovery — from literature retrieval to scored drug candidates — deployed live on Vercel.**

[Live Demo](https://drug-discovery-agent.vercel.app) · [Report Bug](../../issues) · [Request Feature](../../issues)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [System Architecture & Agent Workflow](#system-architecture--agent-workflow)
- [Tech Stack](#tech-stack)
- [Free API Stack](#free-api-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Usage](#usage)
- [Project Structure](#project-structure)
- [Agent Details](#agent-details)
- [ADMET Scoring Methodology](#admet-scoring-methodology)
- [Deployment on Vercel](#deployment-on-vercel)
- [Acknowledgements & Data Sources](#acknowledgements--data-sources)
- [License](#license)

---

## Overview

Drug discovery costs over **$2 billion** and takes **10–15 years** per approved drug. The first three stages — literature review, target identification, and candidate screening — are the most time-consuming and can take years of manual research.

This project compresses that process into **minutes** using five specialized AI agents, each with a defined role, data source, and output. A researcher types a disease name; the pipeline returns validated protein targets, ranked drug candidates with potency data, ADMET safety predictions, and a full research report — all from publicly available, free scientific databases.

> **Course:** Architecture of AI Agents  
> **Stack:** Node.js · Next.js 14 · Vercel · Google Gemini 2.0 Flash  
> **All APIs used are 100% free — no paid subscriptions required**

---

## Key Features

| Feature | Description |
|---------|-------------|
| **5-Agent Pipeline** | Each agent has a dedicated role, system prompt, and data source — not a single monolithic LLM call |
| **Real Scientific Data** | Pulls from PubMed, ChEMBL, UniProt, PubChem, and RCSB PDB — actual research databases |
| **Dual ADMET Prediction** | Lipinski Rule-of-Five (PubChem, always available) + pkCSM toxicity API (when accessible) |
| **Structured Gene Extraction** | Three-layer gene extraction: regex from query, Gemini JSON-mode, disease-curated seed list |
| **Transparent Scoring** | Drug score capped at 70/100 for rule-based ADMET, 100/100 only when pkCSM confirms toxicity |
| **Live Vercel Deployment** | Each agent runs as a separate Next.js API route with `maxDuration: 60` and Fluid Compute |
| **Expandable UI** | Click any completed agent card to expand: paper list with PMID links, target details with PDB links, molecule cards with SMILES |
| **Rendered Research Report** | Markdown-rendered report with clickable PMID citations, molecule table, and downloadable .txt |
| **Zero External UI Libraries** | Built with plain CSS variables and custom components — no Tailwind, no UI framework |
| **6 Preset Disease Queries** | One-click preset queries for Alzheimer's, Diabetes, Lung Cancer, COVID-19, Parkinson's, Breast Cancer |

---

## System Architecture & Agent Workflow

### High-Level Agent Pipeline

```mermaid
flowchart TD
    U([👤 User Query\ne.g. Alzheimer disease BACE1]) --> L

    subgraph PIPELINE ["  🔄 Sequential Agent Pipeline  "]
        L["📚 Agent 1\nLiterature Agent"]
        H["🧬 Agent 2\nHypothesis Agent"]
        M["⚗️ Agent 3\nMolecular Agent"]
        S["🔬 Agent 4\nSimulation Agent"]
        R["📄 Agent 5\nReport Agent"]
        L -->|genes extracted| H
        H -->|protein targets| M
        M -->|SMILES + IC50| S
        S -->|scored candidates| R
    end

    R --> OUT([📑 Research Report\n+ Scored Molecules])

    PUB[("PubMed\n8 papers")] --> L
    GEM1["Gemini 2.0 Flash\nJSON extraction"] --> L

    UNI[("UniProt REST\nprotein validation")] --> H
    PDB[("RCSB PDB\n3D structures")] --> H

    CHE[("ChEMBL REST\nIC50 ≤ 1µM")] --> M
    PCH[("PubChem REST\nfallback")] --> M

    PCH2[("PubChem\nLipinski props")] --> S
    PKC[("pkCSM API\ntoxicity")] --> S

    GEM2["Gemini 2.0 Flash\nreport writing"] --> R
```

### Technical Architecture (Frontend → API Routes → External APIs)

```mermaid
flowchart LR
    subgraph BROWSER ["  🌐 Browser (Next.js Client)  "]
        UI["app/page.js\nReact UI\nSequential fetch calls"]
    end

    subgraph VERCEL ["  ▲ Vercel Serverless (Edge Runtime)  "]
        direction TB
        A1["POST /api/literature\nmaxDuration: 60s"]
        A2["POST /api/hypothesis\nmaxDuration: 60s"]
        A3["POST /api/molecular\nmaxDuration: 60s"]
        A4["POST /api/simulation\nmaxDuration: 60s"]
        A5["POST /api/report\nmaxDuration: 60s"]
    end

    subgraph EXTERNAL ["  🌍 External Free APIs  "]
        direction TB
        E1["NCBI Entrez\nPubMed"]
        E2["UniProt REST\nRCSB PDB"]
        E3["ChEMBL REST\nPubChem PUG"]
        E4["PubChem Props\npkCSM"]
        E5["Google AI Studio\nGemini 2.0 Flash"]
    end

    UI -- "①" --> A1 --> E1 & E5
    UI -- "②" --> A2 --> E2
    UI -- "③" --> A3 --> E3
    UI -- "④" --> A4 --> E4
    UI -- "⑤" --> A5 --> E5
```

### Data Flow Per Agent

```mermaid
sequenceDiagram
    actor User
    participant UI as Browser UI
    participant L  as /api/literature
    participant H  as /api/hypothesis
    participant M  as /api/molecular
    participant S  as /api/simulation
    participant R  as /api/report

    User->>UI: Enter disease query
    UI->>L: POST {query}
    L-->>UI: {papers[], genes[]}

    UI->>H: POST {genes[]}
    H-->>UI: {targets[]}

    UI->>M: POST {targets[]}
    M-->>UI: {molecules[]}

    UI->>S: POST {molecules[]}
    S-->>UI: {scored[]}

    UI->>R: POST {query, papers, targets, scored}
    R-->>UI: {report: "markdown string"}

    UI->>User: Rendered report + molecule cards
```

### Gene Extraction Strategy (3-Layer Redundancy)

```mermaid
flowchart LR
    Q["Query string\n'Alzheimer BACE1'"]

    Q --> L1["Layer 1: Regex\nExtract UPPERCASE\n2-8 char tokens"]
    Q --> L2["Layer 2: Disease Map\nCurated seed genes\nper disease category"]
    Q --> L3["Layer 3: Gemini JSON\nJSON-mode forces\nvalid array output"]

    L1 & L2 & L3 --> D["Deduplicate\n+ Slice to 6"]
    D --> G["Final genes[]\nBACE1, APP, APOE,\nPSEN1, PSEN2, MAPT"]
```

---

## Tech Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Frontend** | Next.js (App Router) | 14.2.30 | Pages, API routes, server components |
| **Runtime** | Node.js | 20 LTS | JavaScript runtime |
| **LLM SDK** | @google/generative-ai | ^0.24.0 | Direct Google AI Studio access |
| **Deployment** | Vercel (Hobby Plan) | — | Serverless hosting, Fluid Compute |
| **Styling** | Custom CSS (CSS variables) | — | No Tailwind, no UI framework |
| **Language** | JavaScript (ES Modules) | ES2022 | `"type": "module"` in package.json |

> **Why no LangChain, no AutoGen?**  
> Both frameworks add significant dependency weight and introduce LLM routing issues (AutoGen's `"api_type": "google"` incorrectly routes to Vertex AI instead of AI Studio). This project uses `@google/generative-ai` directly — one package, zero routing ambiguity, full control.

---

## Free API Stack

Every API used in this project is **completely free**. No credit card required for any of them except Gemini (Google account only).

| API | Provider | Auth | Purpose | Rate Limit |
|-----|----------|------|---------|------------|
| **Gemini 2.0 Flash** | Google AI Studio | API Key (free) | LLM: gene extraction, report writing | 1,500 req/day |
| **NCBI Entrez** | NCBI / PubMed | API Key (free) | Search + fetch research papers | 10 req/s with key |
| **ChEMBL REST** | EMBL-EBI | None | Drug candidates with IC50 data | None |
| **PubChem PUG REST** | NCBI | None | Compound fallback + Lipinski properties | None |
| **UniProt REST** | UniProt Consortium | None | Human protein validation (TSV format) | None |
| **RCSB PDB Search** | RCSB | None | 3D crystal structures by UniProt ID | None |
| **pkCSM API** | University of Queensland | None | ADMET toxicity predictions | Moderate |

> **Why PubChem for Lipinski instead of RDKit?**  
> RDKit has no Node.js package. PubChem's Property API returns `MolecularWeight`, `XLogP`, `HBondDonorCount`, `HBondAcceptorCount`, `TPSA`, and `RotatableBondCount` directly from its curated database — more accurate than local computation.

---

## Prerequisites

Install the following before starting:

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | 20 LTS | [nodejs.org](https://nodejs.org) |
| **Git** | Latest | [git-scm.com](https://git-scm.com/download/win) |
| **VS Code** | Latest | [code.visualstudio.com](https://code.visualstudio.com) |

**Free API Keys to obtain before running:**

1. **Gemini API Key** → [aistudio.google.com](https://aistudio.google.com) → Sign in → **Get API Key** → Create API key
2. **NCBI API Key** → [ncbi.nlm.nih.gov/account](https://www.ncbi.nlm.nih.gov/account/) → Register → Settings → API Key Management → Create API Key

---

## Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/drug-discovery-agent.git
cd drug-discovery-agent

# 2. Install dependencies (only one external package)
npm install

# 3. Create environment file
cp .env.example .env.local
# Then open .env.local and fill in your API keys

# 4. Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Variables

Create a `.env.local` file in the project root with the following variables:

```env
# Google AI Studio — Gemini 2.0 Flash (replaces GPT-4o, completely free)
# Get from: https://aistudio.google.com → Get API Key
GEMINI_API_KEY=AIzaSy_your_key_here

# NCBI Entrez API — PubMed faster rate limits (3 req/s → 10 req/s with key)
# Get from: https://www.ncbi.nlm.nih.gov/account/ → Settings → API Key Management
NCBI_API_KEY=your_ncbi_key_here

# Your email — required by NCBI Entrez usage policy
ENTREZ_EMAIL=your_email@example.com
```

**`.env.local` is git-ignored by default in Next.js. Never commit real keys.**

For Vercel deployment, add these same three variables in:  
**Vercel Dashboard → Project → Settings → Environment Variables**

---

## Usage

### Running Locally

```bash
npm run dev     # Start development server at localhost:3000
npm run build   # Build for production
npm run start   # Start production server
npm run test    # Run all tool tests (node test.mjs)
```

### Running the Test Suite

```bash
npm run test
```

Expected output when all APIs are working:

```
=== Drug Discovery Agent — Full Test Suite ===

  Gemini JSON mode...                    ✅ PASS → genes=["BACE1","APP","APOE"]
  Gemini plain text...                   ✅ PASS → OK
  PubMed...                              ✅ PASS → 2 papers | The β-Secretase BACE1...
  UniProt TSV (protein name NOT undef).. ✅ PASS → Beta-secretase 1
  Gene regex extraction from query...    ✅ PASS → BACE1
  ChEMBL...                              ✅ PASS → 2 molecules | CHEMBL3670375
  PubChem Lipinski...                    ✅ PASS → MW=180.16 LogP=1.2 passes=true
  ADMET rule-based...                    ✅ PASS → AMES=0 hERG=0 HIA=1 BBB=1
  Molecule scoring...                    ✅ PASS → 100/100

=== Done ===
```

### Using the Application

1. Open [http://localhost:3000](http://localhost:3000)
2. Type a disease and/or target gene in the search box, or click a preset
3. Click **Discover**
4. Watch each agent complete in sequence — click any agent card (▼) to expand its details
5. Read the rendered research report at the bottom
6. Click **Download Report** to save as `.txt`

**Recommended first query:** `Alzheimer's disease BACE1`  
**Queries with most ChEMBL data:** BACE1, EGFR, DPP4, HER2, LRRK2

---

## Project Structure

```
drug-discovery-agent/
│
├── app/                          # Next.js App Router
│   ├── layout.js                 # Root HTML layout
│   ├── page.js                   # Main React UI (client component)
│   ├── globals.css               # All styles (CSS variables, no Tailwind)
│   └── api/                      # Serverless API routes — one per agent
│       ├── literature/route.js   # Agent 1: PubMed search + gene extraction
│       ├── hypothesis/route.js   # Agent 2: UniProt + PDB validation
│       ├── molecular/route.js    # Agent 3: ChEMBL + PubChem candidates
│       ├── simulation/route.js   # Agent 4: ADMET scoring
│       └── report/route.js       # Agent 5: Gemini report generation
│
├── lib/                          # Shared library
│   ├── gemini.js                 # Gemini SDK wrapper (askGemini, askGeminiJSON)
│   └── tools/                    # One file per external API
│       ├── pubmed.js             # NCBI Entrez: esearch + esummary + efetch
│       ├── uniprot.js            # UniProt REST (TSV format — avoids JSON nesting issues)
│       ├── chembl.js             # ChEMBL REST: target search + activity filter
│       ├── pubchem.js            # PubChem PUG REST: compound search + property fetch
│       ├── pdb.js                # RCSB PDB: structure search by UniProt accession
│       └── admet.js              # Rule-based Lipinski + pkCSM toxicity API
│
├── test.mjs                      # Full test suite (node test.mjs)
├── vercel.json                   # maxDuration: 60 per route
├── .env.local                    # Local secrets (git-ignored)
├── .env.example                  # Template for environment variables
├── package.json                  # type: "module", single dependency
└── next.config.mjs               # Minimal Next.js config
```

---

## Agent Details

### Agent 1 — Literature Agent (`/api/literature`)

**Data source:** NCBI Entrez (PubMed)  
**LLM:** Gemini 2.0 Flash (JSON mode)

1. Calls `esearch` to get up to 8 relevant paper IDs
2. Calls `esummary` (JSON) for structured metadata (title, year, authors)
3. Calls `efetch` (plain text) for full abstracts — avoids XML parsing in Edge Runtime
4. Cleans the abstract text: strips author lines, PMID lines, numbered titles
5. Extracts genes via **three parallel layers**:
   - **Regex:** Uppercase 2–8 character tokens from the query string
   - **Disease map:** Curated gene lists for 10 common disease categories
   - **Gemini JSON-mode:** `responseMimeType: "application/json"` forces a valid `{"genes":[...]}` array
6. Deduplicates and returns up to 6 gene symbols

**Output:** `{ papers[], genes[], rationale }`

---

### Agent 2 — Hypothesis Agent (`/api/hypothesis`)

**Data sources:** UniProt REST, RCSB PDB Search API

1. For each gene (up to 5), queries UniProt using **TSV format** — avoids fragile nested JSON paths
2. Parses TSV columns: accession, gene names, protein name, function description
3. Queries RCSB PDB Search API by UniProt accession for experimental 3D structures
4. If UniProt returns no result for a gene, creates a stub target entry so the pipeline continues

**Why TSV instead of JSON?**  
UniProt's JSON response nests protein names under `proteinDescription.recommendedName.fullName.value` — but some entries use `submittedName` instead, causing `undefined`. TSV returns flat tab-separated strings that never produce undefined.

**Output:** `{ targets[] }` — each with `accession`, `gene`, `protein`, `function`, `pdbStructures[]`

---

### Agent 3 — Molecular Agent (`/api/molecular`)

**Data sources:** ChEMBL REST API, PubChem PUG REST

1. For each validated target (up to 3), searches ChEMBL for the target ChEMBL ID
2. Filters activities: `standard_type=IC50`, `pchembl_value≥6` (IC50 ≤ 1 µM — pharmaceutical potency standard)
3. Orders by descending pIC50 (highest potency first)
4. Falls back to PubChem compound name search if ChEMBL returns nothing

**Output:** `{ molecules[] }` — each with `chemblId`, `smiles`, `target`, `ic50Nm`, `pIC50`, `source`

---

### Agent 4 — Simulation Agent (`/api/simulation`)

**Data sources:** PubChem PUG REST (Lipinski), pkCSM API (toxicity)

Processes up to 5 molecules **sequentially** (pkCSM rate limits parallel requests):

1. **PubChem Lipinski:** Fetches `MolecularWeight`, `XLogP`, `HBondDonorCount`, `HBondAcceptorCount`, `TPSA`, `RotatableBondCount` by SMILES — always reliable
2. **pkCSM Toxicity:** Sends SMILES to `ames_toxicity` and `herg_karim` endpoints sequentially with 12s timeout each
3. **Rule-based fallback:** If pkCSM is unavailable, computes ADMET from Lipinski values using published cutoffs
4. Scores each molecule (see [ADMET Scoring Methodology](#admet-scoring-methodology))
5. Sorts descending by drug score

**Output:** `{ scored[] }` — molecules sorted by `drugScore`, each with `lipinski`, `toxicity`, `method`

---

### Agent 5 — Report Agent (`/api/report`)

**LLM:** Gemini 2.0 Flash (4096 token output limit)

Builds a structured prompt containing:
- Disease query
- Numbered paper list with PMIDs and years
- Validated targets with UniProt accessions and function descriptions
- Full molecule table: ChEMBL ID | Target | pIC50 | IC50 | MW | LogP | Lipinski | AMES | hERG | Score | Method

The system instruction requires Gemini to:
- Write exactly 650–750 words
- Use `## Section` headers and `**bold**` formatting
- Cite PMIDs inline as `[PMID:XXXXXXXX]` with exact IDs from the paper list
- Include the molecule table verbatim
- End with a computational disclaimer

**Output:** `{ report: "markdown string" }` rendered in the browser with clickable PMID links

---

## ADMET Scoring Methodology

ADMET = **A**bsorption · **D**istribution · **M**etabolism · **E**xcretion · **T**oxicity

### Scoring Breakdown

```
Maximum score depends on data source:

┌─────────────────────────────┬───────────────┬────────────────┐
│ Property                    │ pkCSM Source  │ Rule-based     │
├─────────────────────────────┼───────────────┼────────────────┤
│ Lipinski Ro5 compliance     │    25 pts     │    25 pts      │
│ AMES mutagenicity (0=safe)  │    25 pts     │    15 pts      │
│ hERG cardiotoxicity (0=safe)│    25 pts     │    15 pts      │
│ Hepatotoxicity (0=safe)     │    25 pts     │    15 pts      │
├─────────────────────────────┼───────────────┼────────────────┤
│ MAXIMUM SCORE               │  100 / 100    │   70 / 100     │
└─────────────────────────────┴───────────────┴────────────────┘
```

### Lipinski Rule of Five (Ro5)

A molecule passes if it has **≤1 violation** of:

| Rule | Threshold | Property |
|------|-----------|---------|
| Molecular Weight | ≤ 500 Da | Oral absorption |
| H-Bond Donors | ≤ 5 | Membrane permeability |
| H-Bond Acceptors | ≤ 10 | Membrane permeability |
| LogP (lipophilicity) | ≤ 5 | Solubility |

Molecules that fail Lipinski are flagged **"Not Oral"** in the UI — they may still be useful as injected drugs but are unsuitable for oral administration.

### Rule-Based ADMET Cutoffs

When pkCSM is unavailable, the following published cutoffs apply:

| Property | Cutoff | Prediction |
|----------|--------|-----------|
| BBB penetration | TPSA < 90, MW < 400, 1 ≤ LogP ≤ 3, HBD < 3 | 1 = penetrates |
| HIA (oral absorption) | TPSA < 140, MW < 500 | 1 = absorbed |
| hERG cardiac risk | LogP > 4.5 AND HBD < 2 | 1 = risk |
| Hepatotoxicity | LogP > 5 OR MW > 590 | 1 = risk |
| AMES mutagenicity | LogP > 4 AND HBA > 8 | 1 = mutagenic |

> **Disclaimer:** All ADMET predictions are computational estimates. They do not replace experimental validation (in vitro IC50 assays, cell-based toxicity, in vivo studies).

---

## Deployment on Vercel

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/drug-discovery-agent.git
git push -u origin main
```

### Step 2 — Import on Vercel

1. Go to [vercel.com](https://vercel.com) → Sign in with GitHub
2. Click **Add New Project** → Select `drug-discovery-agent`
3. Framework: **Next.js** (auto-detected)
4. Add Environment Variables:

| Variable | Value |
|----------|-------|
| `GEMINI_API_KEY` | Your Google AI Studio key |
| `NCBI_API_KEY` | Your NCBI key |
| `ENTREZ_EMAIL` | Your email |

5. Click **Deploy**

### Step 3 — Enable Fluid Compute (Critical for Hobby Plan)

Without Fluid Compute, Vercel Hobby plan has a **10-second** serverless function timeout — too short for API chains.

1. Vercel Dashboard → Your Project → **Settings**
2. Left sidebar → **Functions**
3. Enable **Fluid Compute** → Save
4. Redeploy

Fluid Compute extends the Hobby plan limit to **300 seconds**, well above the 60-second `maxDuration` set per route in `vercel.json`.

### Why Each Agent Is a Separate Route

One combined pipeline endpoint would take 45–90 seconds, exceeding any timeout limit. Splitting into five routes, each called sequentially from the browser, keeps every individual call under 30 seconds and gives the user live progress feedback.

---

## Acknowledgements & Data Sources

This project is built entirely on publicly available scientific databases and free APIs. All data remains the property of the respective providers.

### Data Sources

| Source | What We Use | License / Terms |
|--------|------------|-----------------|
| **PubMed / NCBI** | Research paper titles, abstracts, PMIDs | [NCBI Terms of Use](https://www.ncbi.nlm.nih.gov/home/about/policies/) |
| **ChEMBL** | Drug molecules with experimental IC50 bioactivity data | [CC BY-SA 3.0](https://chembl.gitbook.io/chembl-interface-documentation/frequently-asked-questions/general-questions#what-is-the-chembl-license) |
| **PubChem** | Compound structures, Lipinski physicochemical properties | [Public domain](https://pubchem.ncbi.nlm.nih.gov/docs/about) |
| **UniProt** | Human protein names, accessions, biological function | [CC BY 4.0](https://www.uniprot.org/help/license) |
| **RCSB PDB** | Experimental 3D crystal structures | [CC0 1.0](https://www.rcsb.org/pages/usage-policy) |
| **pkCSM** | ADMET toxicity predictions | [Free academic use](https://biosig.lab.uq.edu.au/pkcsm/) |

### LLM Provider

| Provider | Model | Usage |
|----------|-------|-------|
| **Google AI Studio** | Gemini 2.0 Flash | Gene extraction (JSON mode), research report generation |

### Frameworks & Tools

- [Next.js](https://nextjs.org/) — React framework and API routing
- [Vercel](https://vercel.com/) — Deployment and serverless functions
- [@google/generative-ai](https://www.npmjs.com/package/@google/generative-ai) — Official Google AI Node.js SDK

### Course

> Developed as a course project for **Architecture of AI Agents**  
> Department of Intelligent Systems, University of Lahore

---

## Common Issues & Fixes

| Symptom | Cause | Fix |
|---------|-------|-----|
| `Genes required` error | Gemini returned empty JSON | Ensure `responseMimeType: "application/json"` in `askGeminiJSON` |
| UniProt returns `undefined` | JSON path mismatch | Use TSV format — `&format=tsv` in UniProt URL |
| All ADMET shows `N/A` | pkCSM blocking parallel requests | `predictToxicity` now runs sequentially with rule-based fallback |
| `504` timeout on Vercel | Fluid Compute not enabled | Enable in Vercel → Settings → Functions → Fluid Compute |
| `MODULE_TYPELESS_PACKAGE_JSON` | Missing `"type": "module"` | Add `"type": "module"` to `package.json` |
| Report truncated mid-sentence | `maxOutputTokens` too low | Set `maxOutputTokens: 4096` in Report Agent Gemini call |
| Score 100/100 for all molecules | Rule-based ADMET passes everything | Rule-based now capped at 70/100; 100 only with pkCSM data |

---

## License

```
MIT License

Copyright (c) 2025 Syed Aun Ali Kazmi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">

**Built with Node.js · Next.js · Gemini 2.0 Flash · Deployed on Vercel**

*Computational predictions only — not for clinical use*

</div>
