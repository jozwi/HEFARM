# HE-FARM Biosecurity Wizard — Quick Start

> **One-page guide for training sessions.** For the full user manual see [USER_GUIDE.md](USER_GUIDE.md). For technical details see [TECHNICAL_GUIDE.md](TECHNICAL_GUIDE.md).

---

## 1. Start the Tool (30 seconds)

Open a terminal in the tool folder and run:

```
python3 -m http.server 8000
```

Then open your browser to **http://localhost:8000**

> If your trainer provided a web link, simply open that link instead.

---

## 2. Use the Tool (5–10 minutes)

### Step 1 — Farm Profile

Select your **farm type**, **production system**, and **size**. Check any biosecurity measures you already have in place. Choose **Operator** (simpler) or **Advisor** (includes economics). Click **Generate Workflow**.

### Step 2 — Adjust Risk Sliders

For each farm process step, set three sliders (0–5 each):

| Slider | Question it answers | 0 | 3 | 5 |
|--------|---------------------|---|---|---|
| **Likelihood** | How often could a breach happen? | Never | Sometimes | Regularly |
| **Exposure** | How many animals would be affected? | None | One section | Entire herd |
| **Control Maturity** | How good are current controls? | No controls | Written SOPs | Validated & audited |

Steps with **red borders** are your highest priorities. Click **Get Recommendations**.

### Step 3 — Review & Select Interventions

Browse recommended measures in three bundles:

- **Quick Wins** — easy to implement, meaningful effect
- **High Impact** — biggest effect, may require more investment
- **Balanced** — best value for effort

Click **Select for plan** on measures you want to include in your action plan. A **transport impact preview** appears when you select measures, showing:

- Before/after channel transport rates with measure tags: D1.3 measures in **blue** (e.g., "Foot bath (0.95)"), HE-FARM technologies in **orange** (e.g., "COUNTERFOG nano-aerosolisation (0.95)")
- Channel risk adjustment (e.g., "Channel risk: 328 → 3 (-99%)") — reductions capped at 99%
- Step risk reductions from back-propagation

---

## 3. Export Your Report

Click **Export Report (Print/PDF)** → choose **Save as PDF** in the print dialog.

Your report includes:

- Farm profile and risk assessment summary
- Selected interventions with efficacy ranges and evidence sources
- Monitoring checklist for each selected measure
- Evidence citations and disclaimer

---

## What the Outputs Mean

| Output | What it tells you |
|--------|-------------------|
| **Risk score** (0–100) | How much attention each step needs (higher = more urgent) |
| **Channel risk** | Which of the 9 D1.3 pathogen transmission routes are most concerning |
| **Transport impact** | How selected measures reduce D1.3 transport rates per channel |
| **Efficacy range** (low–base–high %) | Expected risk reduction: worst case — typical — best case |
| **D1.3 measure tags** | Which D1.3 mitigation measures each intervention maps to, with coefficients |
| **Effort badge** (low / medium / high) | How difficult the measure is to implement |

**Key point:** The tool keeps risk priority, expected reduction, and economics as **three separate lenses** — they measure different things and are intentionally not combined into a single score.

---

*HE-FARM — Holistic and Evidence-based Farm Assessment of Resilience against Microbes*
*Project funded by the European Union*
