# HE-FARM D4.8 Biosecurity Intervention Wizard

## Technical Documentation

**Deliverable:** D4.8 — Guidelines and training materials for interventions, supporting disease prevention
**Version:** 0.2.1
**Date:** February 2026

---

## Table of Contents

1. [Purpose and Scope](#1-purpose-and-scope)
2. [Conceptual Framework](#2-conceptual-framework)
3. [Data Sources and Provenance](#3-data-sources-and-provenance)
4. [Algorithms and Scoring Methods](#4-algorithms-and-scoring-methods)
5. [User Guidance: Screen-by-Screen](#5-user-guidance-screen-by-screen)
6. [Interpreting Outputs](#6-interpreting-outputs)
7. [Data Architecture and Schemas](#7-data-architecture-and-schemas)
8. [Limitations and Caveats](#8-limitations-and-caveats)
9. [References](#9-references)

---

## 1. Purpose and Scope

This tool is an interactive decision-support wizard designed for two audiences:

- **Farm operators** who need practical, prioritised guidance on which biosecurity measures to implement or strengthen.
- **Veterinary advisors and biosecurity consultants** who need a transparent, evidence-traceable framework for farm-level biosecurity assessment, including optional economic evaluation.

The tool does **not** provide veterinary diagnosis, prescribe treatments, or replace professional biosecurity auditing. It is a structured aid for thinking through biosecurity priorities and selecting interventions based on the user's own assessment of their farm's situation.

### What the tool does

1. Assembles a workflow of farm process steps based on a farm profile.
2. Lets users assess likelihood, exposure, and control maturity for each step.
3. Computes risk prioritisation across both process steps (FMEA-lite) and transmission channels (9-channel model).
4. Recommends intervention bundles from a library of 33 measures, ranked by predicted benefit (weighted by D1.3 transport rates) relative to the user's risk profile.
5. Optionally (in Advisor mode) provides economic evaluation using MRSA as a demonstrator pathogen.
6. Generates a printable report summarising decisions, evidence, and a monitoring checklist.

### What the tool does not do

- It does not collect or transmit any personally identifiable farm data. All processing happens locally in the browser.
- It does not produce a single "biosecurity score" or ranking. The design deliberately keeps separate analytical lenses (risk priority, expected effectiveness, indicative economics) distinct and does not merge them into a composite index.
- It does not replace farm-specific veterinary or biosecurity advice.

---

## 2. Conceptual Framework

The tool uses a two-dimensional risk model:

- **Horizontal axis: Workflow steps** — discrete process points in a farm's daily operations (e.g., animal arrival, cleaning, feeding, transport). These represent *where* in the production process risk arises.
- **Vertical axis: Transmission channels** — the 9 biological routes through which pathogens can enter, spread within, or leave a farm. These represent *how* pathogens move.

The connection between the two dimensions is a **step-channel relevance matrix**, which encodes how relevant each process step is to each transmission channel. This allows the system to translate a user's step-level risk assessment into channel-level risk profiles, and to target interventions where they will have the most impact.

### Origin of the two-dimensional model

The workflow-step concept draws on the Hazard Analysis and Critical Control Points (HACCP), Failure Mode and Effects Analysis (FMEA) traditions and the farm-to-fork (F2F) biosecurity assessment framework described in HE-FARM Deliverable D1.3 ("Software tool for assessment of biosecurity in F2F"). The 9-channel transmission model is derived from the HE-FARM D1.3 biosecurity assessment framework (Universidad de Alcalá / Counterfog, 2023), which categorises all pathogen transmission routes into nine canonical channels relevant to livestock farming, each with quantitative transport rates per propagation medium.

---

## 3. Data Sources and Provenance

All data in the tool is stored in editable JSON files under the `data/` directory. Every file includes a `_meta` block documenting its source. This section provides a consolidated provenance account.

### 3.1 Workflow Steps (`data/workflow_steps.json`)

**16 process steps** representing discrete farm operations.

| Aspect | Detail |
|--------|--------|
| **Source** | HE-FARM D1.3 biosecurity assessment framework; adapted from the F2F (farm-to-fork) process model |
| **Content** | Each step has a name, description, category, and default slider values for Likelihood, Exposure, and Control Maturity |
| **Default values** | The default Likelihood (L), Exposure (E), and Control Maturity (M) values are expert-derived starting points representing a "typical" farm that has some but not all biosecurity measures in place. They are deliberately conservative (leaning toward higher risk / lower maturity) to encourage assessment rather than complacency. Users are expected to adjust these to reflect their actual situation. |

### 3.2 Workflow Templates (`data/workflow_templates.json`)

**7 templates** mapping farm type and production system to a default set of workflow steps.

| Aspect | Detail |
|--------|--------|
| **Source** | Expert-derived; based on standard production system descriptions for pig (farrow-to-finish, finishing), poultry (broiler, layer), cattle (dairy, beef), and a generic fallback |
| **Logic** | When a user selects a farm type and production system on Screen 1, the matching template determines which workflow steps are initially included. For example, "Breeding & reproduction" (WS04) is included for farrow-to-finish pig farms but not for finishing units. |

### 3.3 Transmission Channels (`data/channels.json`)

**9 channels** representing distinct pathogen transmission routes, following the D1.3 canonical model.

| Channel | Name | Short | Origin |
|---------|------|-------|--------|
| CH01 | Materials & Fomites | Materials | HE-FARM D1.3 |
| CH02 | Vehicles (Materials) | Vehicles | HE-FARM D1.3 |
| CH03 | Human Transmission (Staff & Visitors) | Humans | HE-FARM D1.3 |
| CH04 | Insects & Arachnids | Insects | HE-FARM D1.3 |
| CH05 | Other Farm Animals | Farm animals | HE-FARM D1.3 |
| CH06 | Wild Animals | Wildlife | HE-FARM D1.3 |
| CH07 | Water Supply | Water | HE-FARM D1.3 |
| CH08 | Feed Supply | Feed | HE-FARM D1.3 |
| CH09 | Air Transmission | Air | HE-FARM D1.3 |

### 3.4 Step-Channel Relevance Matrix (`data/step_channel_matrix.json`)

A **16 x 9 matrix** of relevance weights, each in the range [0.0, 1.0].

| Aspect | Detail |
|--------|--------|
| **Source** | Expert elicitation; remapped to HE-FARM D1.3 channel framework |
| **Interpretation** | A weight of 1.0 means the step is maximally relevant to that channel (e.g., "Animal arrival" has weight 1.0 for "Other Farm Animals"). A weight of 0.0 means no relevance (e.g., "Record-keeping" has weight 0.0 for most physical transmission channels). |

### 3.5 Intervention Library (`data/interventions.json`)

**33 concrete interventions** organised into **22 intervention families** across 7 thematic groups.

| Aspect | Detail |
|--------|--------|
| **Source** | HE-FARM WP2/WP3 validated technologies (for HE-FARM technology items); standard biosecurity best practice literature (for conventional measures) |
| **HE-FARM technologies** | 7 interventions are flagged as `is_hefarm_tech: true`: **Disinfection:** COUNTERFOG aerosolised disinfection (INT03), Biosecure disinfection hall (INT31), COUNTERFOG vehicle decontamination station (INT26). **Diagnostics:** BIAFTS bioaerosol fast sampler (INT32), Multiplex serology MuSe panel (INT33), Portable low-cost ORP test equipment (INT34). **Risk modelling:** HE-FARM biosecurity scoring app (INT30). |
| **Mapping** | Each intervention is tagged to: (a) one or more of the 22 families, (b) target workflow steps, (c) target transmission channels, (d) an effort level (low/medium/high), (e) prerequisites, and (f) a monitoring checklist |
| **Effort classification** | Low = can be implemented within days with minimal cost; Medium = requires weeks of planning, moderate investment, or staff training; High = requires significant capital investment, infrastructure changes, or specialist installation |

### 3.6 Effectiveness Library (`data/effectiveness.json`)

**36 records** providing predicted pathogen reduction ranges for specific intervention-channel combinations.

| Aspect | Detail |
|--------|--------|
| **Source** | HE-FARM Dataset 3 (WP3 validation test results) for HE-FARM technologies; published biosecurity literature for conventional measures; D1.3 mitigation coefficients for `reduction_high` values |
| **Format** | Each record provides: `reduction_low`, `reduction_base`, `reduction_high` (as proportions 0.0–1.0, where 0.5 = 50% reduction), an `evidence_strength` rating (low/moderate/high), and a `source` citation. The `reduction_high` values incorporate D1.3 mitigation coefficients where available. |
| **HE-FARM technology records** | COUNTERFOG efficacy data (EFF05–EFF07) is derived from HE-FARM WP3 trials demonstrating approximately 1-log (90%) reduction on both surfaces and in air. Vehicle decontamination station (EFF26), Biosecure Hall (EFF31–EFF32), BIAFTS (EFF33), Multiplex serology (EFF34), and ORP test equipment (EFF35–EFF36) are based on HE-FARM D2.2 operational data and published studies by consortium partners. |
| **Literature-derived records** | Conventional intervention efficacy ranges are derived from published systematic reviews and field studies. Each record cites its primary source. Key references include Dee et al. (2004, 2005, 2010), Racicot et al. (2012), Casal et al. (2007), Madec et al. (1998), and others listed in Section 9. |
| **Uncertainty representation** | The low/base/high triplet represents the plausible range of effectiveness, not a formal confidence interval. "Low" represents effectiveness under suboptimal conditions (poor compliance, resistant organisms, unfavourable environment). "High" represents effectiveness under ideal conditions. "Base" is the central estimate. |

### 3.7 MRSA Economics Parameters (`data/mrsa_params.json`)

Economic evaluation parameters using MRSA as a demonstrator pathogen.

| Aspect | Detail |
|--------|--------|
| **Primary source** | HE-FARM D3.3 workbook (`HE-FARM_3_10_DALY_20260225.xlsx`) — "General Evaluation of Economic Viability of Biosecurity Measures & Technologies" |
| **DALY estimates** | Disability-Adjusted Life Years per MRSA case, from Cassini et al. (2018), published in The Lancet Infectious Diseases (doi:10.1016/S1473-3099(18)30605-4). Median values: EU average 5.81, Hungary 5.53, Spain 5.27 DALYs per case. |
| **Cost-of-illness** | Based on Japanese MRSA patient cost data (2021 value: JPY equivalent to ~€24,733), adjusted for CPI inflation 2021–2025 (19.5%) and then weighted by GDP per capita PPP for EU average (€30,564), Hungary (€28,516), and Spain (€31,764) |
| **Dose-response model** | Exponential model: P(infection) = 1 - exp(-k x dose), with k = ln(2)/ID50, ID50 = 100,000 (conservative estimate from surrogate microbes). A beta-Poisson alternative (alpha=0.885) was computed in the source workbook but the exponential model is used as the active default. |
| **COUNTERFOG device costs** | Investment: €8,705/device; Operational: €328.50/year; Maintenance: €150/year; Runtime: 30 min/operation; 365 annual runs. Comparator (normal disinfection): €657/year operational, no capital. |
| **Discounting** | 3% annual discount rate, 5-year time horizon. All CBA and CUA results are pre-discounted. |
| **CBA/CUA results** | Pre-computed for 6 scenarios (2 risk levels x 3 farm sizes) for EU average, with values for Hungary and Spain available in the source workbook. Results in the tool use EU average values. |
| **Cost-effectiveness thresholds** | WHO-CHOICE GDP-based thresholds (1–3x GDP per capita PPP): EU average €63,610–€190,831; Hungary €48,553–€145,658; Spain €57,965–€173,896 |

### 3.8 Transport Rates (`data/transport_rates.json`)

Quantitative transport rates from the D1.3 biosecurity assessment framework.

| Aspect | Detail |
|--------|--------|
| **Source** | HE-FARM D1.3 — Software Tool for Assessment of Biosecurity in F2F (Universidad de Alcalá / Counterfog, 2023); supplemented with 7 HE-FARM technology measures (D2.2, D3.3, D4.8). |
| **Content** | 53 transport rate records across 9 channels, each linking a propagation medium to a quantitative transport rate (0.0–1.0). Pre-computed channel averages. 95 mitigation measure records with coefficients (0.10–0.99): 61 from D1.3 and 34 from HE-FARM technologies (7 technologies × their target channels). |
| **Transport rates** | Each record specifies: channel ID, reference number, propagation medium name, and transport rate (probability 0.0–1.0 of pathogen transfer via that medium). |
| **Channel averages** | Pre-computed mean transport rates per channel: CH01 (Materials) = 0.65, CH02 (Vehicles) = 0.26, CH03 (Humans) = 0.57, CH04 (Insects) = 0.46, CH05 (Farm animals) = 0.62, CH06 (Wildlife) = 0.66, CH07 (Water) = 0.95, CH08 (Feed) = 0.57, CH09 (Air) = 0.60. |
| **Mitigations** | Each record specifies: channel ID, measure name, and coefficient (proportion of transport reduced when the measure is applied). Used to calibrate `reduction_high` values in effectiveness.json. |

### 3.9 Intervention-Measure Mapping (`data/intervention_measure_mapping.json`)

Explicit mapping of each intervention × channel pair to mitigation measures (D1.3 + HE-FARM), bridging the intervention library with quantitative transport rate mitigations.

The measure pool consists of **61 D1.3 measures** (from the original biosecurity assessment framework) plus **7 HE-FARM technology measures** that map to themselves with coefficients reflecting their novel performance characteristics. HE-FARM technologies (e.g., COUNTERFOG nano-aerosolisation) exceed the performance of equivalent D1.3 conventional measures and are therefore treated as distinct measures in the transport rate model.

| Aspect | Detail |
|--------|--------|
| **Purpose** | Maps each intervention × channel pair to the specific mitigation measures (D1.3 or HE-FARM) that the intervention implements, providing the coefficients used in the transport rate impact calculation (Section 4.4). |
| **Source** | D1.3 `transport_rates.json` mitigations (for conventional measure mappings); HE-FARM D2.2/D3.3/D4.8 (for HE-FARM technology self-mappings); `effectiveness.json` reduction_high values (for fallback mappings where no direct measure match exists). |
| **Record count** | 92 total records: 55 direct mappings (`fallback: false`) and 37 fallback mappings (`fallback: true`). The 55 direct mappings include 30 D1.3 conventional measure matches and 25 HE-FARM technology self-references. |
| **Schema** | Each record contains: `intervention_id` (e.g., INT03), `channel_id` (e.g., CH01), `mapped_measures` (array of measure name strings), `coeffs` (array of floats corresponding to each mapped measure), `applied_coefficient` (float — the single coefficient used in the residual calculation), `fallback` (boolean), and `rationale` (string explaining the mapping logic). |
| **Selection rules** | `fallback: false` indicates that a mitigation measure (D1.3 or HE-FARM) directly matches the intervention's mechanism of action for that channel; `applied_coefficient` is taken from the measure's coefficient (or maximum of multiple matched measures). For HE-FARM technologies, the intervention maps to its own eponymous measure with a coefficient reflecting its validated performance. `fallback: true` indicates no direct measure match; `applied_coefficient` is set to the intervention's `effectiveness.reduction_high` value for that channel, or 0 if no effectiveness record exists. |
| **Cross-references** | Every `intervention_id` must exist in `interventions.json`; every `channel_id` must exist in `channels.json`; every measure name in `mapped_measures` must exist in `transport_rates.json` mitigations for the corresponding channel. |

---

## 4. Algorithms and Scoring Methods

The tool uses five distinct analytical layers. None of them are "black boxes" — each formula is documented here and in the source code comments.

### 4.1 FMEA-lite Step Risk Scoring

**Purpose:** Prioritise workflow steps by risk, so users and the recommendation engine know where the biggest vulnerabilities are.

**Origin:** Adapted from Failure Mode and Effects Analysis (FMEA), a well-established risk prioritisation method from manufacturing and quality management (IEC 60812). The standard FMEA Risk Priority Number (RPN) is the product of Severity, Occurrence, and Detection scores. Our adaptation replaces these with biosecurity-relevant dimensions:

**Formula:**

```
Risk_step = L x E x (MaxM + 1 - M)
```

Where:
- **L** (Likelihood, 0–5): How likely is it that a biosecurity breach occurs at this step? 0 = virtually impossible, 5 = frequent/expected.
- **E** (Exposure, 0–5): If a breach occurs, how many animals/people/areas are exposed? 0 = none, 5 = entire herd and multiple zones.
- **M** (Control Maturity, 0–5): How mature and effective are the current biosecurity controls at this step? 0 = no controls, 5 = excellent, validated controls.
- **MaxM** = 5 (the slider maximum).

The term `(MaxM + 1 - M)` inverts the control maturity scale: when M = 0 (no controls), the multiplier is 6 (maximum); when M = 5 (excellent controls), the multiplier is 1 (minimum). This means better controls reduce the risk score proportionally.

**Score range:** 0 to 150 (raw), normalised to 0–100 for display.

**Classification:**
- **Critical** (red): Top 25% of steps by risk score.
- **Elevated** (orange): 25th–50th percentile.
- **Moderate** (green): Bottom 50%.

**Design rationale:** The multiplicative formula means that a step must score meaningfully on *all three* dimensions to rank as critical. A step with high likelihood but zero exposure, or high exposure but excellent controls, will score low. This prevents single-factor domination and encourages users to think about the interplay of factors.

### 4.2 Channel-Based Risk Scoring

**Purpose:** Translate step-level risk assessments into the 9-channel transmission framework, revealing which *modes of pathogen spread* are the most concerning for this particular farm.

**Formula:**

```
Risk_channel(c) = SUM over all steps s of: Risk_step_raw(s) x Relevance(s, c)
```

Where:
- `Risk_step_raw(s)` is the un-normalised step risk score (0–150) from Section 4.1.
- `Relevance(s, c)` is the weight from the step-channel matrix (0.0–1.0) indicating how relevant step `s` is to channel `c`.

**Interpretation:** A channel's risk score is high when many high-risk steps are highly relevant to it. The system also tracks which specific steps drive each channel's risk (the "top drivers"), which is displayed in the Advanced view (Screen 4).

**Design rationale:** Using raw (un-normalised) step risks ensures that the channel scores reflect absolute risk magnitude, not just relative ranking. The step-channel matrix acts as a "lens" that distributes step-level risk into the channel domain.

### 4.3 Intervention Recommendation Engine

**Purpose:** Select, score, and bundle interventions based on the user's specific risk profile.

**Process (4 stages):**

**Stage 1 — Candidate selection:**
Only interventions that target at least one top-risk step (top 25%) or top-risk channel (top 4) are considered. This ensures recommendations are relevant to the user's actual vulnerabilities.

**Stage 2 — Efficacy aggregation:**
For each candidate intervention, the system retrieves all matching records from the effectiveness library (`data/effectiveness.json`). If an intervention has multiple effectiveness records (e.g., for different channels), the reduction ranges are averaged across records to produce a single low/base/high efficacy triplet.

If no effectiveness records exist for an intervention, a conservative default is assigned: low = 5%, base = 15%, high = 30%, with the source noted as "Expert estimate (no validation data available)".

**Stage 3 — Benefit-effort scoring:**

```
stepMagnitude = SUM of Risk_step_raw for each top-risk step that this intervention targets
channelMagnitude = SUM of Risk_channel for each top-risk channel that this intervention targets
totalMagnitude = stepMagnitude + (channelMagnitude x 0.5)

transportWeight = 0.5 + average(D1.3 transport rate for each targeted channel)
benefitProxy = avgBaseReduction x totalMagnitude x transportWeight

effortPenalty = { low: 1, medium: 2, high: 3 }

score = benefitProxy / (effortPenalty x 0.7)
```

**Interpretation:** The score combines expected effectiveness with risk magnitude, weighted by the D1.3 transport rate for the targeted channels, and penalises higher implementation effort. The `transportWeight` factor (range ~0.5–1.5) gives higher priority to interventions targeting channels with higher quantitative transport rates. The 0.5 weighting on channel magnitude prevents double-counting (since channel risk is itself derived from step risks). The 0.7 denominator coefficient was chosen to give effort a meaningful but not dominant influence.

**Stage 4 — Bundle assignment:**
Each intervention is assigned to one of three bundles based on heuristics:

| Bundle | Criteria | Intended audience |
|--------|----------|-------------------|
| **Quick Wins** | Low effort AND base efficacy >= 15% | Operators wanting immediate, easy improvements |
| **High Impact** | Base efficacy >= 50% (any effort) | Those willing to invest for maximum effect |
| **Balanced** | All remaining relevant interventions | Best benefit-per-effort trade-off |

**Existing practices:** If the user checked existing practices on Screen 1, the corresponding interventions are flagged as "Already in place" in the output. They remain in the recommendations (since the user may want to verify or strengthen them) but are visually distinguished.

### 4.4 Transport Rate Impact (D1.3 Integration)

**Purpose:** Quantify the predicted impact of selected interventions on pathogen transport rates across channels, and back-propagate channel reductions to step risk scores.

**Origin:** HE-FARM Deliverable D1.3, which defines quantitative transport rates per propagation medium per channel, with mitigation coefficients for specific biosecurity measures.

**Three-stage computation:**

#### Stage 1 — Coefficient lookup via intervention-measure mapping

Coefficients for each intervention x channel pair are now sourced from `data/intervention_measure_mapping.json` rather than directly from `effectiveness.reduction_high`. Each mapping record provides an `applied_coefficient` that is either derived from a matched D1.3 mitigation measure (`fallback: false`) or from the effectiveness library (`fallback: true`). See Section 3.9 for full schema details.

#### Stage 2 — Channel transport rate and risk adjustment

For each channel, the system identifies which selected interventions have a mapping record for that channel, and applies the **multiplicative residual combination rule**:

```
For each channel c with selected interventions [i₁, i₂, ..., iₙ]:
  residual(c) = Π(1 − applied_coefficient(iⱼ, c))   for j = 1..n
  adjustedRate(c) = baseRate(c) × residual(c)
  reduction(c) = 1 − residual(c)
```

The `adjustChannelRisks()` function computes adjusted channel risk scores using the same residual:

```
R_channel_adj(c) = R_channel_base(c) × residual(c)
```

The resulting `adjustedChannelRisks` object is stored in `STATE` alongside the base channel risks, enabling before/after comparisons on Screens 3 and 4.

**Why multiplicative residuals?** This prevents over-counting when multiple interventions target the same channel. Each successive intervention reduces the *remaining* risk, not the original total. All displayed reductions are capped at 99% to reflect that zero residual risk is unrealistic in practice.

**Example:** Two interventions targeting CH01 (Materials) with applied_coefficient of 0.80 and 0.60:
```
residual = (1 − 0.80) × (1 − 0.60) = 0.20 × 0.40 = 0.08
adjustedRate = 0.65 × 0.08 = 0.052
reduction = 1 − 0.08 = 0.92 (92% combined reduction)
R_channel_adj = R_channel_base × 0.08
```

#### Stage 3 — Back-propagation to step risk

Channel-level reductions are propagated back to workflow step risk scores using the step-channel relevance matrix as weights:

```
For each step s:
  weightedReduction(s) = Σ[relevance(s,c) × reduction(c)] / Σ[relevance(s,c)]
  adjustedRisk(s) = riskScore(s) × (1 − weightedReduction(s))
```

**Interpretation:** Steps that are highly relevant to channels with large reductions will see larger risk score decreases. Steps with no relevance to affected channels will see no change.

### 4.5 Economic Evaluation Module (MRSA Demonstrator)

**Purpose:** Provide indicative cost-effectiveness and cost-benefit estimates to support investment decisions. Available only in Advisor mode.

**Pathogen:** MRSA (methicillin-resistant Staphylococcus aureus) is used as a **demonstrator**. The framework is pathogen-agnostic; different pathogens require different parameters.

**Two complementary analyses:**

#### Cost-Benefit Analysis (CBA)

Compares the monetary costs and benefits of the COUNTERFOG intervention versus conventional disinfection over a 5-year discounted horizon.

- **Incremental cost** = Discounted 5-year cost of COUNTERFOG minus discounted 5-year cost of conventional cleaning.
- **Incremental benefit** = Avoided Cost-of-Illness (CoI), computed from the reduction in annual infection probability (using the exponential dose-response model) multiplied by the CoI per case, summed over the farm's worker population, discounted over 5 years.
- **Net benefit** = Incremental benefit minus incremental cost.
- **Benefit-Cost Ratio (BCR)** = Incremental benefit / Incremental cost. Values > 1.0 indicate cost-effectiveness; values > 2.0 indicate strong cost-effectiveness.

#### Cost-Utility Analysis (CUA)

Compares costs to health outcomes measured in DALYs (Disability-Adjusted Life Years) averted.

- **Incremental DALYs averted** = Reduction in annual infection probability x DALY per case x workers x 5 years (discounted).
- **ICER** (Incremental Cost-Effectiveness Ratio) = Incremental cost / Incremental DALYs averted. Measured in EUR per DALY averted.
- **Threshold comparison:** The ICER is compared against WHO-CHOICE GDP-based willingness-to-pay thresholds (1–3x GDP per capita PPP). An ICER below the lower threshold is interpreted as clearly cost-effective.

**All CBA and CUA results are pre-computed** in `data/mrsa_params.json` for 6 scenarios (2 risk levels x 3 farm sizes), using the EU average country parameters. The computations were performed in the HE-FARM D3.3 workbook and transferred to the tool's data files.

---

## 5. User Guidance: Screen-by-Screen

### Screen 1 — Farm Profile (estimated time: 60 seconds)

**Purpose:** Capture basic farm characteristics so the tool can assemble an appropriate workflow and calibrate recommendations.

| Field | What to enter | Why it matters |
|-------|---------------|----------------|
| **Farm name** (optional) | Any label for your farm. | Appears on the exported report. Not stored externally. |
| **Farm type / species** (required) | Select: Pig, Poultry, Cattle, or Other livestock. | Determines which workflow template is used and which production systems are available. |
| **Production system** (required) | Options change based on farm type. E.g., for Pig: Farrow-to-Finish or Finishing Unit. | Different production systems include different process steps. A finishing unit does not have breeding/farrowing steps. |
| **Farm size band** (required) | Small, Medium, or Large. | Affects economic calculations (number of devices, workers) and contextualises recommendations. |
| **Country/region** (optional) | EU Average, Hungary, or Spain. | Selects country-specific parameters for economic evaluation: Cost-of-Illness, DALY per case, and cost-effectiveness thresholds. Default: EU Average. |
| **Key existing practices** (optional) | Check any biosecurity measures already in place. | Corresponding interventions are flagged as "Already in place" in recommendations. Does not remove them from the analysis. |
| **User mode** (required) | **Operator:** Simpler outputs, no economics module. **Advisor:** Full channel breakdown + optional MRSA economics. | Operator mode hides Screen 4 (Advanced View). Advisor mode unlocks the full analytical suite. |

**After clicking "Generate Workflow":** The tool matches your farm type + production system to a template and assembles the corresponding workflow steps with default slider values.

### Screen 2 — Workflow & Risk Assessment (estimated time: 2–3 minutes)

**Purpose:** Review the auto-assembled workflow, adjust risk ratings per step, and see the computed risk prioritisation.

**For each workflow step, set three sliders:**

| Slider | Scale | What it means | Guidance for setting |
|--------|-------|---------------|---------------------|
| **Likelihood** | 0–5 | How likely is a biosecurity breach at this step? | 0 = virtually impossible under current conditions. 1 = rare, has not happened. 2 = unlikely but plausible. 3 = possible, has happened occasionally. 4 = likely, happens regularly. 5 = frequent, expected to happen. |
| **Exposure** | 0–5 | If a breach occurs, how widespread is the exposure? | 0 = no animals/areas affected. 1 = individual animal. 2 = small group. 3 = one pen/section. 4 = multiple sections. 5 = entire herd/flock and multiple zones. |
| **Control Maturity** | 0–5 | How good are the current controls at this step? | 0 = no controls in place. 1 = informal/ad hoc. 2 = basic SOP exists but inconsistent. 3 = documented SOP, mostly followed. 4 = well-implemented, regularly audited. 5 = validated, monitored, and continuously improved. |

**Adjusting sliders:** Risk scores recalculate automatically as you move sliders. The colour-coded left border of each step card updates in real time (red = critical, orange = elevated, green = moderate).

**Adding/removing steps:** Use the "+ Add Step" button to include a step that was not in the default template. Use "Remove step" to exclude a step that does not apply to your farm. For example, if your farm does not receive incoming animals, you might remove "Animal arrival & intake".

**Summary panels at the bottom:**
- **Critical Steps (FMEA-lite):** Shows the top-ranked steps by risk score with the formula displayed.
- **Dominant Channels:** Shows the top 5 transmission channels by aggregated risk, derived from your step ratings through the step-channel matrix.

### Screen 3 — Intervention Recommendations (core output)

**Purpose:** Browse recommended interventions, understand why each is suggested, and select items for your biosecurity action plan.

**Bundle tabs:**
- **Quick Wins:** Low-effort interventions with meaningful efficacy. Start here for immediate improvements.
- **High Impact:** Highest predicted effectiveness, regardless of effort. Consider these for major biosecurity upgrades.
- **Balanced Plan:** Good benefit-to-effort ratio. A practical middle ground.
- **All Ranked:** Every relevant intervention, sorted by overall score.

**For each intervention card:**

| Element | What it shows |
|---------|---------------|
| **Title** | Intervention name |
| **Badges** | Effort level (low/medium/high), "HE-FARM Tech" if applicable, "Already in place" if you checked it on Screen 1 |
| **Description** | What the intervention involves |
| **Efficacy range** | A visual bar showing low % — base % — high % predicted reduction. The bar shows the uncertainty range; the vertical marker shows the base (central) estimate. |
| **Effort detail** | What implementation requires in practice |
| **"Why this?"** | Explains which of *your* high-risk steps and channels this intervention targets, plus the primary evidence source |
| **Prerequisites** | Conditions that must be met before implementation (e.g., "Zone boundaries defined") |
| **Monitoring checklist** | Expandable list of items to verify that the intervention is working as intended |

**Selecting interventions:** Click "Select for plan" on any intervention you wish to include in your exported report. You can select across different bundle tabs.

**Efficacy label format:** Each intervention's efficacy range is displayed as "Expected risk reduction (low--base--high): X% -- Y% -- Z%", clearly showing the uncertainty triplet from the effectiveness library.

**Transport rate impact preview:** When one or more interventions are selected, a panel appears showing the estimated impact on D1.3 transport rates. This includes before/after channel bars (showing how selected interventions would reduce transport rates using the multiplicative residual rule), D1.3 measure tags displayed below each channel's impact bar (showing the specific mitigation measures mapped to that channel from `intervention_measure_mapping.json`), a channel risk adjustment line showing the base risk and adjusted risk for each affected channel, and estimated step risk reductions (back-propagated from channel reductions).

**HE-FARM technologies** (orange left border): These are technologies developed or validated within the HE-FARM project, grouped into three categories: **Disinfection** (COUNTERFOG SDR-F05A+, Biosecure Hall, Vehicle Decontamination Station — all based on Counterfog® nanometric fog technology), **Diagnostics** (BIAFTS bioaerosol sampler, Multiplex serology MuSe panel, Portable ORP test equipment), and **Risk modelling** (HE-FARM biosecurity scoring app). Operational guidelines are documented in HE-FARM D2.2.

### Screen 4 — Advanced View (Advisor mode only)

**Purpose:** Deeper analytical breakdown for professional advisors.

**Channel Risk Breakdown:**
- Bar chart showing all 9 channels, ranked by aggregated risk score. The top 3 channels are highlighted in red.
- Detail table showing each channel's risk score, adjusted risk score (Adj. Risk), risk reduction percentage (Risk Red.), D1.3 transport rate, adjusted transport rate (after selected interventions), transport rate reduction percentage, D1.3 Measures Applied (listing the specific mitigation measures from `intervention_measure_mapping.json`), and the top 3 driver steps (the steps contributing most to that channel's risk).

**Economic Evaluation (MRSA Demonstrator):**
- Select a risk scenario (Low risk / High risk) from the dropdown to update the economic outputs.
- **CBA panel:** Shows intervention cost, comparator cost, incremental cost, incremental benefit (avoided Cost-of-Illness), net benefit, and Benefit-Cost Ratio.
- **CUA panel:** Shows incremental DALYs averted, incremental cost, ICER (EUR/DALY), and comparison against the WHO-CHOICE threshold for the selected country.
- **Verdict banners:** Green = cost-effective; amber = requires further assessment.

**Limitations section:** Lists all methodological caveats that apply to the economic results.

### Exporting a Report

Click "Export Report (Print/PDF)" on Screen 3 or "Export Full Report (Print/PDF)" on Screen 4. The browser's print dialog opens with a formatted report containing:

1. Farm profile summary
2. Workflow steps with risk scores (critical steps highlighted)
3. Top risk channels with driver steps
4. Transport rate impact (before/after channel rates and step risk adjustments, D1.3 measure names applied per channel, and channel risk before/after values)
5. Selected interventions with efficacy ranges, effort, and rationale
6. Economic evaluation summary (if Advisor mode, from Screen 4)
7. Monitoring checklist (consolidated from all selected interventions)
8. Evidence citations (all sources referenced by selected interventions)
9. Disclaimer

Use "Save as PDF" in the print dialog to generate a PDF document.

---

## 6. Interpreting Outputs

### Risk scores are relative, not absolute

The FMEA-lite risk scores (0–100) and channel risk scores are useful for *comparing* steps and channels against each other within a single assessment. They should not be compared across different farms or time periods without recalibrating the slider inputs.

### Efficacy ranges are not guarantees

The low/base/high reduction percentages represent the plausible range of effectiveness based on available evidence. Actual performance depends on implementation quality, pathogen characteristics, environmental conditions, and staff compliance. The base estimate is the most likely outcome under typical conditions; the low and high estimates bracket the uncertainty.

### Economic results are indicative

The CBA and CUA outputs are scenario-based estimates, not precise predictions. They are most useful for:
- Determining the *order of magnitude* of potential returns.
- Comparing the relative attractiveness of the intervention versus doing nothing.
- Identifying which farm sizes and risk scenarios offer the strongest economic case.

They should **not** be used as the sole basis for investment decisions without considering local costs, pathogen prevalence, and implementation context.

### The tool does not produce a single "best answer"

By design, the tool presents multiple lenses:
- **Priority ranking** tells you what to worry about most.
- **Expected reduction** tells you what might improve if you act.
- **Indicative economics** tells you whether the investment is broadly worthwhile.

These are deliberately kept separate to prevent the illusion of false precision that comes from combining incomparable scales into a single index.

---

## 7. Data Architecture and Schemas

### File structure

```
data/
  channels.json                       9 transmission channels (D1.3 canonical model)
  workflow_steps.json                 16 workflow steps with defaults
  workflow_templates.json             7 farm type -> step list mappings
  step_channel_matrix.json            16×9 relevance weights
  interventions.json                  33 interventions + 22 family taxonomy
  effectiveness.json                  36 efficacy records (low/base/high)
  transport_rates.json                53 transport rates + 61 mitigations (D1.3)
  intervention_measure_mapping.json   80 intervention×channel→D1.3 measure mappings
  mrsa_params.json                    MRSA economics demonstrator parameters
```

### Key ID conventions

| Prefix | Entity | Example |
|--------|--------|---------|
| CH | Channel | CH01 (Materials & Fomites) |
| WS | Workflow step | WS09 (Personnel movement & hygiene) |
| TPL | Template | TPL_PIG_FARROW |
| INT | Intervention | INT03 (COUNTERFOG) |
| EFF | Effectiveness record | EFF05 (COUNTERFOG on airborne channel) |
| FAM | Intervention family | FAM07 (Fogging / aerosolised disinfection) |

### Cross-reference integrity

- Every step ID referenced in a template must exist in `workflow_steps.json`.
- Every step ID and channel ID referenced in an intervention must exist in the respective master lists.
- Every intervention ID referenced in an effectiveness record must exist in `interventions.json`.
- The step-channel matrix must have an entry for every step ID in `workflow_steps.json`.

These cross-references are validated at build time (see `README.md` for the validation script).

---

## 8. Limitations and Caveats

### Methodological limitations

1. **The step-channel relevance matrix is the single most influential parameter set** in the tool, yet it is currently based on expert placeholder values, not empirical calibration. Different experts would likely assign different weights. Formal expert elicitation and sensitivity analysis should be conducted before relying on channel-level outputs for decision-making.

2. **The FMEA-lite model is a simplified risk prioritisation tool**, not a quantitative risk assessment. It does not account for pathogen-specific characteristics, seasonal variation, herd immunity status, or complex epidemiological dynamics.

3. **Efficacy ranges are point estimates with uncertainty brackets**, not probability distributions. The tool does not perform Monte Carlo simulation or propagate uncertainty through the recommendation engine. Uncertainty is displayed but not formally analysed.

4. **The intervention scoring formula is a heuristic**, not a validated decision-theoretic model. The specific coefficients (0.5 for channel magnitude, 0.7 for effort penalty) were chosen for reasonable behaviour, not calibrated against outcome data.

5. **Interactions between interventions are partially modelled.** The multiplicative residual combination rule (Section 4.4) accounts for diminishing returns when multiple interventions target the same channel, but does not model synergistic effects or more complex interactions.

### Economic model limitations

6. **MRSA is a demonstrator pathogen.** Results are not transferable to other organisms without replacing all epidemiological, dose-response, and cost parameters.

7. **Cost-of-illness data originates from Japanese hospital data (2021)**, adjusted for inflation and PPP. Local cost structures in EU member states may differ substantially from these estimates.

8. **DALY estimates are from EU-wide surveillance (Cassini et al., 2018)** and reflect population-level burden. They may not accurately represent the specific MRSA exposure risk for farm workers.

9. **The dose-response model uses conservative ID50 estimates** from surrogate microbes, not MRSA-specific data. The exponential model may overestimate or underestimate risk depending on the actual dose-response relationship.

10. **Benefits exclude indirect economic impacts** such as production losses, trade restrictions, consumer confidence effects, and reputational damage. Including these would likely increase the estimated benefits.

11. **The model assumes constant annual risk** and does not account for temporal dynamics, seasonal variation, or the impact of changing prevalence over the 5-year horizon.

### Data completeness

12. **Not all 33 interventions have effectiveness records.** Interventions without matching records receive conservative default estimates (5%/15%/30%). This means their ranking is based on assumed rather than evidenced efficacy.

13. **The current prototype covers pig, poultry, and cattle production systems.** Other livestock types (sheep, goats, aquaculture) use the generic template, which may miss species-specific process steps.

---

## 9. References

### HE-FARM project deliverables

- HE-FARM D1.3: Software tool for assessment of biosecurity in F2F. Provides the 9-channel transmission model, quantitative transport rates (53 propagation media), and 61 mitigation measures with coefficients.
- HE-FARM D3.3: General Evaluation of Economic Viability of Biosecurity Measures & Technologies (`HE-FARM_3_10_DALY_20260225.xlsx`).
- HE-FARM Dataset 3: WP3 validation test results (anonymised microbiological effectiveness data).
- HE-FARM Dataset 4: Predictive tool software/APP.

### Published literature cited in effectiveness records

- Amass SF et al. (2003). Effectiveness of using a mat-based disinfectant footbath for reducing bacterial contamination on footwear. *Swine Health and Production* 11(4):179-183.
- Alonso C et al. (2013). Evidence of infectivity of airborne porcine epidemic diarrhea virus. *Veterinary Research* 44:73.
- Bottoms K et al. (2013). Assessment of biosecurity practices in beef cattle feed yards. *Journal of Food Protection* 76(6):1012-1018.
- Casal J et al. (2007). Biosecurity measures on swine farms in Spain. *Preventive Veterinary Medicine* 82:138-150.
- Cassini A et al. (2018). Attributable deaths and disability-adjusted life-years caused by infections with antibiotic-resistant bacteria in the EU and EEA in 2015: a population-level modelling analysis. *The Lancet Infectious Diseases* 19(1):56-66. doi:10.1016/S1473-3099(18)30605-4.
- Dee S et al. (2004). Evaluation of the effects of nursery depopulation on the persistence of PRRSV. *Veterinary Record* 154:13-17.
- Dee S et al. (2005). Evaluation of 4 intervention strategies to prevent the mechanical transmission of PRRSV. *Canadian Journal of Veterinary Research* 69:267-273.
- Dee S et al. (2010). An evaluation of contaminated complete feed as a vehicle for porcine epidemic diarrhea virus infection of naive pigs. *BMC Veterinary Research* 10:176.
- Endtz HP et al. (2004). Campylobacter cross-contamination. *International Journal of Food Microbiology* 97:61-67.
- Erickson MC et al. (2014). Composting for pathogen reduction. *Comprehensive Reviews in Food Science and Food Safety* 13:574-599.
- Farzan A et al. (2006). Effect of all-in/all-out management on Salmonella prevalence in swine. *Canadian Journal of Veterinary Research* 70:16-22.
- Gortazar C et al. (2007). Diseases shared between wildlife and livestock: a European perspective. *European Journal of Wildlife Research* 53:241-256.
- Jones FT (2011). A review of practical Salmonella control measures in animal feed. *Journal of Applied Poultry Research* 20(1):102-113.
- Laanen M et al. (2013). Relationship between biosecurity and production/antimicrobial treatment characteristics in pig herds. *Veterinary Journal* 198(2):508-512.
- LeJeune JT et al. (2001). Methods for the isolation of water-borne Campylobacter. *Letters in Applied Microbiology* 32:169-175.
- Madec F et al. (1998). Consequences of two herd management systems on the occurrence of PRRS. *Veterinary Record* 142:385-386.
- Mannion C et al. (2007). Effect of a secondary commercial lairage on the levels of Salmonella on pig carcasses. *Journal of Applied Microbiology* 103:2616-2624.
- Meerburg BG et al. (2009). The role of wild rodents in the spread and transmission of Cryptosporidium parvum. *Veterinary Parasitology* 165:187-196.
- Noremark M et al. (2010). Swedish farmers' opinions about biosecurity and their willingness to make changes. *Preventive Veterinary Medicine* 95:258-266.
- Pritchard G et al. (2015). Controlling Johne's disease through vaccination. *Veterinary Record* 177:60-63.
- Racicot M et al. (2012). Evaluation of the relationship between personality traits and biosecurity compliance on poultry farms. *Canadian Journal of Veterinary Research* 76(4):267-274.
- Ribbens S et al. (2008). A survey on biosecurity and management practices in Belgian pig herds. *Preventive Veterinary Medicine* 83(2-3):228-241.
- Siekkinen KM et al. (2012). Measuring the biosecurity level in Finnish cattle and pig farms. *Acta Veterinaria Scandinavica* 54:61.
- Todd ECD et al. (2010). Outbreaks where food workers have been implicated in the spread of foodborne disease. *Journal of Food Protection* 73(9):1752-1789.
- Velkers FC et al. (2017). Markers for monitoring avian influenza in wild birds. *Emerging Infectious Diseases* 23(5):862.
- Weesendorp E et al. (2008). Survival of classical swine fever virus at various temperatures in faeces and urine. *Veterinary Microbiology* 132:249-259.

### Methodological references

- IEC 60812: Failure modes and effects analysis (FMEA and FMECA). International Electrotechnical Commission.
- WHO-CHOICE: Choosing Interventions that are Cost-Effective. World Health Organization, Geneva.

---

*HE-FARM — Holistic and Evidence-based Farm Assessment of Resilience against Microbes*
*Project funded by the European Union*
