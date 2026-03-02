# HE-FARM Biosecurity Intervention Wizard — User Guide

**Deliverable D4.8** — Guidelines and training materials for interventions, supporting disease prevention

**Version:** 0.2.1 | **Date:** February 2026

> For a one-page summary, see [QUICK_START.md](QUICK_START.md). For technical/developer documentation, see [TECHNICAL_GUIDE.md](TECHNICAL_GUIDE.md).

---

## Table of Contents

1. [What This Tool Is (and Is Not)](#1-what-this-tool-is-and-is-not)
2. [Who Should Use It](#2-who-should-use-it)
3. [Before You Start](#3-before-you-start)
4. [How to Use the Four Screens](#4-how-to-use-the-four-screens)
5. [Understanding the Outputs](#5-understanding-the-outputs)
6. [Monitoring and Verification](#6-monitoring-and-verification)
7. [The Exported Report](#7-the-exported-report)
8. [Limitations and Disclaimers](#8-limitations-and-disclaimers)
9. [FAQ / Troubleshooting](#9-faq--troubleshooting)
10. [Citation and Evidence](#10-citation-and-evidence)

---

## 1. What This Tool Is (and Is Not)

### What it does

The HE-FARM Biosecurity Intervention Wizard is a **structured decision-support tool** that helps you think through your farm's biosecurity step by step. It:

- Assembles a workflow of your key farm processes (receiving animals, cleaning, transport, etc.)
- Lets you rate each process step for how risky it is
- Identifies your highest-priority weak points
- Recommends practical biosecurity measures with expected effectiveness ranges
- Generates a printable action plan with monitoring checklists and evidence sources

The whole process takes about **5–10 minutes**.

### What it does NOT do

- **It is not a diagnostic test.** It does not detect pathogens or measure contamination.
- **It is not a substitute for professional advice.** Always consult your veterinarian or biosecurity advisor for farm-specific decisions.
- **It does not transmit your data.** Everything runs locally in your web browser. No information leaves your computer.
- **It does not produce a single "biosecurity grade."** The tool deliberately keeps different types of analysis separate (see [Section 5](#5-understanding-the-outputs)).

### About MRSA as a demonstrator

The optional economics module (available in Advisor mode) uses **MRSA** (methicillin-resistant Staphylococcus aureus) as a demonstrator pathogen. This was chosen because good economic data exists. The rest of the tool — the workflow, risk assessment, and intervention recommendations — is **pathogen-agnostic** and applies to general farm biosecurity.

---

## 2. Who Should Use It

### Operator Mode

**For:** Farm managers, farm workers in training, production supervisors.

**What you get:** A streamlined 3-screen experience (Farm Profile → Workflow & Risk → Interventions). The outputs focus on practical priorities and recommended measures without economic analysis. This mode is designed to be completed in under 10 minutes.

### Advisor Mode

**For:** Veterinarians, biosecurity consultants, auditors, agricultural authorities.

**What you get:** Everything in Operator mode, plus a fourth screen with:
- Detailed channel-based risk breakdown (bar chart and table)
- Optional economic evaluation using MRSA as a demonstrator (Cost-Benefit Analysis and Cost-Utility Analysis)

**Which should I choose?** If you are doing a quick self-assessment of your farm, use **Operator**. If you need detailed analytics, economic arguments for investment, or are advising others, use **Advisor**.

---

## 3. Before You Start

### What you need

- **Your farm type and production system** (e.g., pig farrow-to-finish, poultry broiler, cattle dairy)
- **Your rough farm size** (small, medium, or large)
- **A sense of your current biosecurity practices** — what you already have in place
- **Your judgement on risk for each farm process** — you do not need exact data; honest estimates work well

### Time needed

About **5–10 minutes** for the full assessment. Exporting the report takes an additional minute.

### How to access the tool

**Option A — Web link:** If your trainer or project coordinator provided a URL, simply open it in your browser.

**Option B — Local:** Open a terminal (Command Prompt on Windows, Terminal on Mac/Linux) in the tool's folder and run:

```
python3 -m http.server 8000
```

Then open your browser to **http://localhost:8000**

### Browser requirements

Any modern browser: Chrome, Firefox, Safari, or Edge. A laptop or tablet is recommended for the best experience, though the tool also works on phones.

---

## 4. How to Use the Four Screens

### Screen 1: Farm Profile (about 1 minute)

This is where you describe your farm. The tool uses this information to assemble a tailored workflow.

**Fill in the following fields:**

| Field | What to enter | Example |
|-------|---------------|---------|
| **Farm name** (optional) | Any label you like | "Szabo Farm" |
| **Farm type** | Your main livestock species | Pig |
| **Production system** | Your specific production model (options update based on farm type) | Farrow-to-Finish |
| **Farm size** | Small, Medium, or Large | Medium |
| **Country** (optional) | Used for economics; default is EU Average | Hungary |

**Existing practices:** Check any biosecurity measures you already have in place (e.g., boot dips, PPE change protocol, quarantine). This does not remove them from the analysis — it flags them as "Already in place" so you can see what is new versus what you are already doing.

**User mode:** Choose Operator or Advisor (see [Section 2](#2-who-should-use-it)).

Click **Generate Workflow** to proceed.

### Screen 2: Workflow & Risk Assessment (about 2–3 minutes)

The tool has assembled a list of farm process steps based on your profile. Each step represents a point in your operation where biosecurity risks can arise.

**Review the steps.** You can:
- **Remove a step** that does not apply to your farm (click the × button)
- **Add a step** that is missing (click "+ Add Step" and select from the list)

**Set the three sliders for each step:**

#### Likelihood (0–5): "How often could a biosecurity breach happen here?"

| Value | Meaning | Example |
|-------|---------|---------|
| 0 | Never happens | N/A — this step has zero risk exposure |
| 1 | Very rare | Has never happened, extremely unlikely |
| 2 | Unlikely | Happened once in many years |
| 3 | Possible | Has happened a few times in recent years |
| 4 | Likely | Happens several times per year |
| 5 | Very likely | Happens regularly, almost expected |

#### Exposure (0–5): "If a breach occurs, how many animals or areas are affected?"

| Value | Meaning | Example |
|-------|---------|---------|
| 0 | None | No animals would be exposed |
| 1 | Minimal | A few animals in one pen |
| 2 | Limited | One pen or housing section |
| 3 | Moderate | Multiple pens or one building |
| 4 | Extensive | Multiple buildings or most of the herd |
| 5 | Total | The entire herd and all farm areas |

#### Control Maturity (0–5): "How good are your current controls at this step?"

| Value | Meaning | Example |
|-------|---------|---------|
| 0 | No controls | Nothing in place |
| 1 | Ad hoc | Some informal practices, not consistent |
| 2 | Basic | Written procedures exist but compliance is variable |
| 3 | Established | Written SOPs, regular training, mostly followed |
| 4 | Managed | SOPs with monitoring, records, periodic review |
| 5 | Optimised | Validated controls, regular auditing, continuous improvement |

> **Tip:** Higher Control Maturity means **lower** risk. The tool inverts this slider so that good controls reduce the risk score.

**Colour coding on each step:**

- **Red border** = Critical (top 25% of risk scores) — these need the most attention
- **Orange border** = Elevated — worth reviewing
- **No highlight** = Moderate — lower priority

**Summary panels at the bottom** show your top critical steps and the dominant transmission channels (e.g., Materials & Fomites, Humans, Vehicles). These give you a quick overview of where your biggest vulnerabilities are.

Click **Get Recommendations** to proceed.

### Screen 3: Interventions (the core output)

This is the main output screen. Based on your risk profile, the tool recommends biosecurity measures organised in three bundles:

| Bundle | What it contains | When to use it |
|--------|-----------------|----------------|
| **Quick Wins** | Low-effort measures with meaningful effect | You want fast improvements with minimal cost |
| **High Impact** | Most effective measures, may require investment | You are willing to invest for maximum biosecurity improvement |
| **Balanced** | Best value-for-effort trade-offs | You want a balanced approach |
| **All Ranked** | Every relevant intervention, sorted by priority | You want to see everything |

**How to read an intervention card:**

- **Title** — Name of the measure
- **Effort badge** (low / medium / high) — How difficult it is to implement
- **HE-FARM Tech badge** — This measure uses a technology developed or validated by the HE-FARM project. Three categories: Disinfection (COUNTERFOG, Biosecure Hall, Vehicle Decontamination Station), Diagnostics (BIAFTS sampler, Multiplex Serology, ORP test equipment), and Risk Modelling (HE-FARM biosecurity app)
- **Already in place badge** — You checked this as an existing practice on Screen 1
- **Description** — What the measure involves
- **Efficacy bar** — Shows the expected pathogen reduction as a range with the label "Expected risk reduction (low--base--high): X% -- Y% -- Z%". Hover over the label to see a tooltip explaining that the low value reflects worst-case conditions (poor compliance, resistant organisms), the base value is the typical most likely reduction, and the high value reflects ideal conditions.
- **"Why this?"** — Explains which of your high-risk steps and channels this measure addresses, plus the evidence source
- **Prerequisites** — What you need to have in place first (if any)
- **Monitoring checklist** — Click to expand; shows what you should check to verify the measure is working

**Transport rate impact preview:** When you select one or more interventions, a panel appears below the intervention list showing the estimated impact on pathogen transport rates. This includes:
- **Before/after channel bars** showing how the selected measures would reduce transport rates on each affected channel (using the quantitative model). Below each channel bar, **measure tags** are listed with their coefficients. D1.3 conventional measures appear in **blue** tags (e.g., "Foot bath (0.95)"), while HE-FARM technology measures appear in **orange** tags (e.g., "COUNTERFOG nano-aerosolisation (0.95)"). Measures that come from the effectiveness library fallback rather than a direct mapping are shown with dashed styling and an "(est.)" suffix to indicate they are estimated. Combined reductions are capped at 99%.
- **Channel risk line** showing the adjusted channel risk score with before/after values and percentage change (e.g., "Channel risk: 328 -> 7 (-98%)")
- **Step risk adjustments** showing how channel-level reductions translate back to reduced risk scores on your workflow steps

**To build your action plan:** Click **Select for plan** on each measure you want to include. Then click **Export Report** to generate a printable PDF.

### Screen 4: Advanced View (Advisor mode only)

This screen provides deeper analytics for veterinary advisors and consultants.

#### Channel Risk Breakdown

A **bar chart** showing the risk level for each of the 9 transmission channels, based on your workflow assessment. Below it, a **detail table** shows which specific workflow steps drive each channel's risk, along with additional columns:
- **Adj. Risk** — the adjusted channel risk score after applying selected interventions
- **Risk Red.** — the percentage reduction in channel risk achieved by the selected interventions
- **D1.3 Measures Applied** — the specific D1.3 mitigation measures being applied to each channel, with their coefficients

The 9 channels (from HE-FARM D1.3) are:
1. Materials & Fomites
2. Vehicles (Materials)
3. Human Transmission (Staff & Visitors)
4. Insects & Arachnids
5. Other Farm Animals
6. Wild Animals
7. Water Supply
8. Feed Supply
9. Air Transmission

The detail table now also shows the **D1.3 transport rate** for each channel, the **adjusted rate** after applying selected interventions, and the **reduction percentage**.

#### Economic Evaluation (MRSA Demonstrator)

This module compares the **COUNTERFOG aerosolised disinfection system** against conventional cleaning/disinfection, using MRSA as a demonstrator pathogen.

**Two analyses are shown:**

- **Cost-Benefit Analysis (CBA):** Are the monetary benefits (avoided treatment costs) greater than the investment? The key number is the **Benefit-Cost Ratio (BCR)**. A BCR above 1.0 means benefits exceed costs.
- **Cost-Utility Analysis (CUA):** How much does it cost per unit of health gained? The key number is the **ICER (Incremental Cost-Effectiveness Ratio)**, measured in EUR per DALY averted. Lower is better. The tool compares this against WHO thresholds.

You can switch between **Low risk** and **High risk** scenarios using the dropdown.

> **Important:** These are indicative estimates using MRSA as an example. Actual cost-effectiveness depends on your local pathogen prevalence, farm conditions, and implementation quality. Do not treat these numbers as precise predictions.

---

## 5. Understanding the Outputs

The tool gives you three separate views of your biosecurity situation. They are kept separate on purpose — they answer different questions and should not be mixed into a single number.

### Lens 1: Risk Priority (FMEA-lite)

**Question it answers:** "Which farm processes need the most attention?"

The risk score for each step is calculated as:

> **Risk = Likelihood × Exposure × Lack-of-control**

where "Lack-of-control" is the inverse of your Control Maturity rating. The resulting score (0–100) tells you which steps are the most vulnerable. Steps in the **top 25%** are marked as critical.

**What to do with this:** Focus your resources on the critical steps first. If a step scores high because of poor controls (low M), investing in better controls there will have the biggest impact.

### Lens 2: Channel Criticality

**Question it answers:** "Which routes of pathogen spread are most concerning on my farm?"

The tool translates your step-level assessments into the 9 transmission channels. For example, if "Animal arrival & intake" scores very high, the "Incoming animals" and "Transport" channels will also score high.

**What to do with this:** Channels with the highest risk scores indicate your most vulnerable transmission routes. The recommended interventions are specifically targeted at these channels.

### Lens 3: Intervention Efficacy

**Question it answers:** "How much could each measure reduce the risk?"

Each intervention shows an efficacy range (low / base / high) expressed as a percentage reduction. The **base** value is the most likely outcome. The **low** and **high** values show what to expect under worst-case and best-case conditions.

**What to do with this:** Compare the efficacy ranges across interventions. A measure with base efficacy of 60% will typically have more impact than one at 20%, but also consider the effort level required.

### Economics (Advisor mode only)

**Question it answers:** "Is the investment worthwhile from a health economics perspective?"

The CBA tells you if the monetary benefits outweigh the costs. The CUA tells you how much it costs per unit of health gained, compared against international thresholds.

**What to do with this:** Use these numbers as supporting evidence when making investment cases, not as the sole basis for decisions.

---

## 6. Monitoring and Verification

Each intervention in the tool comes with a **monitoring checklist** — specific things you should check to verify the measure is working.

### General guidance

| Aspect | Recommendation |
|--------|---------------|
| **Who monitors?** | Assign a named person responsible for each measure |
| **How often?** | Daily for operational checks (e.g., boot dip freshness), weekly for inspections, monthly or quarterly for formal reviews |
| **What to record?** | Date, who checked, finding (OK / issue found), corrective action taken |
| **How to know it is working?** | Use proxy indicators: are surfaces visibly clean? Are protocols being followed? Are environmental monitoring results trending in the right direction? |
| **When to escalate?** | If checks repeatedly fail, if monitoring results worsen, or if a disease event occurs despite controls |

### Example monitoring actions

| Intervention | What to check | Frequency |
|-------------|---------------|-----------|
| Boot dip stations | Disinfectant concentration, boot contact time, solution freshness | Daily |
| PPE change protocol | Compliance observation, PPE condition, laundry schedule | Weekly spot checks |
| COUNTERFOG system | Surface swab counts pre/post-treatment, device maintenance log, runtime records | After each treatment cycle |
| Biosecure Hall | Cycle count (shot counter), biocide tank level, coupon efficacy testing (UNE EN-16437) | Per shift / weekly |
| Vehicle Decontamination Station | Vehicle decontamination log, surface swab sampling (mesophiles, coliforms, Salmonella) | Per vehicle / monthly |
| BIAFTS sampler | Sampling schedule adherence, lab results (CFU, PCR Ct values), device sterilisation log | Per sampling campaign |
| Portable ORP equipment | Sensor calibration (225 mV reference), detection time vs plate count comparison | Per test batch |
| Visitor log | All visitors signed in, biosecurity briefing completed, PPE issued | Every visit |
| Environmental monitoring | Sampling results within acceptable limits, trend analysis | Monthly or as per sampling schedule |

### Using the report for monitoring

The exported report includes a consolidated **Monitoring Checklist** section. Print this section and post it in your farm office or biosecurity station as a daily/weekly reference.

---

## 7. The Exported Report

### What is included

The printed report contains the following sections:

1. **Farm Profile** — Your inputs from Screen 1 (farm type, size, country, existing practices, user mode)
2. **Workflow & Critical Steps** — All workflow steps ranked by risk, with the critical steps highlighted
3. **Top Risk Channels** — The 5 highest-risk transmission channels and their driver steps
4. **Transport Rate Impact** — Before/after channel transport rates and estimated step risk reductions, including the D1.3 measure names applied to each channel, channel risk before/after scores, and a note explaining coefficient sources (direct D1.3 mapping vs. effectiveness library fallback)
5. **Selected Interventions** — Your chosen measures with efficacy ranges, effort levels, and rationale
6. **Economic Evaluation** (Advisor mode only) — CBA and CUA results with disclaimers
7. **Monitoring Checklist** — Combined monitoring items from all selected interventions
8. **Evidence Citations** — Sources for the efficacy data behind your recommendations
9. **Disclaimer** — Important notes on uncertainty, limitations, and appropriate use

> **Note:** If you did not select any specific interventions, the report automatically includes the top 5 ranked measures.

### How to generate the report

1. On Screen 3 (or Screen 4 in Advisor mode), click **Export Report (Print/PDF)**
2. Your browser's print dialog will open
3. Select **Save as PDF** (or choose your printer)
4. The report is formatted for A4 paper with clean typography and no screen controls

### How to use the report

- **As an action plan:** Share with your team to assign responsibilities and timelines
- **For training:** Use in biosecurity training sessions to discuss priorities and measures
- **For audits:** Present to auditors or authorities as evidence of your biosecurity assessment process
- **For investment cases:** The economic data (Advisor mode) can support funding requests

---

## 8. Limitations and Disclaimers

Please keep the following in mind when using this tool:

- **The outputs depend on your inputs.** The quality of the recommendations is only as good as the slider ratings you provide. If you are uncertain, use conservative estimates (higher likelihood, lower control maturity).

- **Default values are starting points, not truth.** The initial slider values, step-channel weights, and efficacy ranges come from literature and expert estimates. They can and should be adjusted to reflect your specific farm situation.

- **Efficacy percentages are ranges, not guarantees.** A measure showing "30–60% reduction" means that under various conditions, the pathogen reduction could be anywhere in that range. Actual results depend on your implementation quality, pathogen type, and local conditions.

- **The economics module is illustrative.** The MRSA calculations are a demonstrator for the methodology, not a specific cost-effectiveness claim for your farm. Actual costs, infection risks, and health outcomes will differ by location and circumstance.

- **Evidence strength varies.** Some interventions have strong evidence from controlled trials (marked "high" evidence); others rely on limited studies or expert opinion (marked "low"). The tool shows the evidence strength for transparency.

- **This tool does not replace professional advice.** Always consult qualified veterinary and biosecurity professionals before making significant changes to your farm operations.

---

## 9. FAQ / Troubleshooting

### "The page shows a loading error or the screens are blank"

You need to run the tool through an HTTP server, not by opening the HTML file directly. See [Section 3](#3-before-you-start) for setup instructions. If you are already using a server, try a different browser or clear your browser cache.

### "I do not see Screen 4 (Advanced View)"

Screen 4 is only available in **Advisor mode**. Go back to Screen 1, select Advisor mode, and start again.

### "I do not know what value to pick for the sliders"

That is normal — the sliders capture your professional judgement, not exact measurements. Here are some tips:
- **Start with the defaults** and adjust from there based on your experience
- **If unsure, be conservative:** rate Likelihood and Exposure a bit higher, and Control Maturity a bit lower
- **Compare steps to each other:** is "Animal arrival" riskier than "Cleaning & disinfection" on your farm? Adjust relatively
- You can always go back and change your ratings

### "The tool suggests interventions we already use"

This is intentional. Interventions you checked as "existing practices" on Screen 1 appear with an **"Already in place"** badge. This helps you:
- Verify that your current measures are appropriate for your risk profile
- Identify whether you might need to strengthen them (e.g., better compliance or monitoring)
- See what additional measures could complement what you already do

### "Why do I see ranges instead of single numbers?"

Because biosecurity effectiveness depends on many factors (pathogen type, implementation quality, environmental conditions, etc.). Showing a range (low/base/high) is more honest than pretending there is one "right answer." The **base** value is the most likely outcome; the **low** and **high** values show the plausible bounds.

### "Why did my channel risk change when I adjusted a workflow step?"

The channel risk scores are calculated from your step-level ratings using a linking matrix. When you change a slider on a step that is relevant to a particular channel (e.g., "Animal arrival" steps affect the "Other Farm Animals" channel), the channel's risk will update accordingly.

### "Can I save my assessment and come back later?"

The tool automatically saves your session in your browser's local storage. If you close the browser and reopen the same URL later, your previous inputs should be restored. However, clearing your browser data or using a different browser will erase the saved session.

### "Can I use this on my phone?"

Yes, the tool is responsive and works on mobile devices. However, a laptop or tablet provides a better experience, especially for Screen 2 (sliders) and Screen 4 (charts).

### "How do I compare two different assessments?"

Run the tool once, export the report as PDF, then start over with different inputs and export a second PDF. Compare the two documents side by side.

---

## 10. Citation and Evidence

### How to cite this tool

> HE-FARM Consortium (2026). *HE-FARM D4.8 Biosecurity Intervention Wizard* (Version 0.2.1). Deliverable D4.8: Guidelines and training materials for interventions, supporting disease prevention. EU Horizon Europe project, Grant Agreement No. 101084097.

### Key evidence sources

The data and methods behind this tool draw from the following primary sources:

| Source | What it provides |
|--------|-----------------|
| **HE-FARM D1.3** — Software tool for assessment of biosecurity in F2F (UAH/Counterfog, 2023) | The 9-channel transmission model, quantitative transport rates (53 propagation media), and 61 conventional mitigation measures with coefficients. Supplemented with 7 HE-FARM technology measures (34 channel-level entries) with coefficients validated from D2.2/D3.3 trials. |
| **HE-FARM D2.2** — Use and training procedures and manuals (HE-FARM consortium, 2026) | Operational guidelines and specifications for all HE-FARM technologies: COUNTERFOG SDR-F05A+, Biosecure Hall, Vehicle Decontamination Station, BIAFTS sampler, Multiplex Serology (MuSe), Portable ORP test equipment |
| **HE-FARM D3.3** — General Evaluation of Economic Viability (UVMB, 2026) | MRSA economics: QMRA framework, CBA/CUA methodology, dose-response models, cost parameters |
| **HE-FARM WP3 Dataset 3** — Validation test results *(not yet fully integrated; efficacy values based on consortium publications and preliminary estimates)* | Microbiological effectiveness data for HE-FARM technologies. COUNTERFOG trial results (Del Álamo et al., 2022; Pérez-Díaz et al., 2021, 2024) are incorporated; full Dataset 3 integration pending. |
| **Cassini et al. (2019)** — Attributable deaths and DALYs caused by infections with antibiotic-resistant bacteria in the EU/EEA. *The Lancet Infectious Diseases*, 19(1), 56–66. | DALY per case estimates for MRSA by EU/EEA country |
| **Máriáss B. (2025)** — Csirketelepek mikrobiológiai veszélyelemzése. MSc thesis, MATE Budapest. | FMEA methodology for broiler farms, hazard matrix approach, channel-based risk model |

### Intervention-to-measure mapping

The app uses an explicit mapping between interventions and mitigation measures (D1.3 + HE-FARM), stored in `intervention_measure_mapping.json` (92 records). The measure pool consists of **61 D1.3 conventional measures** plus **7 HE-FARM technology measures** that represent novel biosecurity technologies with performance characteristics exceeding their conventional equivalents. This mapping determines how each intervention's effect is quantified at the channel level:

- **Where a direct D1.3 measure match exists** (e.g., "Foot bath" maps to the D1.3 "Foot bath" mitigation measure for the Humans channel), the D1.3 coefficient is used directly. These coefficients come from the quantitative transport rate model in HE-FARM D1.3.
- **Where an HE-FARM technology measure applies** (e.g., INT03 COUNTERFOG maps to "COUNTERFOG nano-aerosolisation" with coefficient 0.95), the technology maps to its own named measure with a coefficient reflecting its validated trial performance from D2.2/D3.3. These coefficients are typically higher than equivalent D1.3 conventional measures because HE-FARM technologies employ novel mechanisms (e.g., nano-aerosolisation vs. traditional nebulisation).
- **Where no direct match exists** (e.g., administrative, diagnostic, or procedural interventions such as visitor logs, training programmes, or surveillance protocols that have no corresponding mitigation measure), the effectiveness library provides fallback estimates derived from published literature and expert judgement. These fallback values are displayed with dashed styling and an "(est.)" suffix throughout the interface to distinguish them from directly-sourced coefficients.

### Evidence strength ratings

Each intervention's effectiveness data is tagged with an evidence strength:

| Rating | Meaning |
|--------|---------|
| **High** | Based on controlled trials or HE-FARM validated technology data |
| **Moderate** | Supported by field studies and published literature |
| **Low** | Based on limited studies, expert opinion, or extrapolation |

These ratings are shown in the intervention cards and in the exported report citations to help you weigh the reliability of each recommendation.

---

*HE-FARM — Holistic and Evidence-based Farm Assessment of Resilience against Microbes*
*Project funded by the European Union*
