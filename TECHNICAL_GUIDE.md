# HE-FARM D4.8 — Technical & Developer Guide

**Deliverable D4.8** — Guidelines and training materials for interventions, supporting disease prevention

**Version:** 0.2.1 | **Date:** February 2026

> For end-user documentation see [USER_GUIDE.md](USER_GUIDE.md). For a one-page overview see [QUICK_START.md](QUICK_START.md). For scientific methodology and provenance narrative see [DOCUMENTATION.md](DOCUMENTATION.md).

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Folder Structure](#2-folder-structure)
3. [Data Schemas](#3-data-schemas)
4. [Algorithms](#4-algorithms)
5. [Assumptions and Units](#5-assumptions-and-units)
6. [Evidence Traceability](#6-evidence-traceability)
7. [Updating Content](#7-updating-content)
8. [Testing and Validation](#8-testing-and-validation)
9. [Accessibility and Usability](#9-accessibility-and-usability)
10. [Deployment](#10-deployment)
11. [Integration Hooks](#11-integration-hooks)
12. [License and Attribution](#12-license-and-attribution)

---

## 1. System Overview

### Architecture

The HE-FARM D4.8 Biosecurity Intervention Wizard is a **static, client-side single-page application** with zero external dependencies.

| Component | Technology | Description |
|-----------|-----------|-------------|
| Markup | `index.html` | Single HTML file with 4 screen sections + print report section |
| Styling | `styles.css` | Responsive CSS with `@media print` rules for PDF export |
| Logic | `app.js` | Vanilla JavaScript — data loading, state management, algorithms, DOM rendering |
| Data | `data/*.json` | 9 JSON files with all domain data (no hardcoded values in JS) |

### Key properties

- **No backend required.** All computation happens in the browser.
- **No external API calls.** The tool works fully offline once files are loaded.
- **No build step.** Serve the folder as-is with any HTTP server.
- **Total size:** < 200 KB including all JSON data.
- **Browser compatibility:** Chrome 90+, Firefox 88+, Safari 14+, Edge 90+.

### Privacy model

- No data is transmitted to any server.
- Optional `localStorage` persistence stores session data in the user's browser only.
- No cookies, analytics, or tracking of any kind.
- Clearing browser data erases the saved session.

### Related documentation

| Document | Purpose |
|----------|---------|
| [USER_GUIDE.md](USER_GUIDE.md) | Non-technical user manual (operators, advisors) |
| [QUICK_START.md](QUICK_START.md) | One-page training handout |
| [DOCUMENTATION.md](DOCUMENTATION.md) | Scientific methodology, data provenance, references |
| [README.md](README.md) | Developer quick-start and data editing guide |

---

## 2. Folder Structure

```
/
├── index.html                   # Main application (4 screens + print report)
├── styles.css                   # Stylesheet (responsive + print-friendly)
├── app.js                       # All application logic (~1200 lines)
├── QUICK_START.md               # One-page user quick start
├── USER_GUIDE.md                # Full user guide (operators + advisors)
├── TECHNICAL_GUIDE.md           # This file
├── DOCUMENTATION.md             # Scientific/methodological documentation
├── README.md                    # Developer quick reference
└── data/
    ├── channels.json            # 9 transmission channels (D1.3 canonical model)
    ├── workflow_steps.json      # 16 master workflow steps
    ├── workflow_templates.json  # 7 farm-type templates
    ├── step_channel_matrix.json # 16×9 relevance weight matrix
    ├── interventions.json       # 22 families + 33 interventions
    ├── effectiveness.json       # 36 efficacy records (low/base/high)
    ├── transport_rates.json     # 53 transport rates + 95 mitigations (61 D1.3 + 34 HE-FARM)
    ├── intervention_measure_mapping.json  # 92 intervention-to-measure mappings (55 direct + 37 fallback)
    └── mrsa_params.json         # MRSA economics demonstrator parameters
```

---

## 3. Data Schemas

All data files are JSON. Each file has a `_meta` object with `description`, `version`, and `source` fields.

### 3.1 channels.json

**Purpose:** Defines the 9 biosecurity risk transmission channels (the "vertical" dimension of the risk model).

**Record count:** 9

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `id` | string | yes | `CH01`–`CH09` | Unique channel identifier |
| `name` | string | yes | free text | Full formal channel name |
| `short` | string | yes | free text (< 20 chars) | Abbreviated display name |
| `description` | string | yes | free text | Detailed explanation |
| `icon` | string | no | Unicode emoji | Display icon (e.g., "💨") |

**Example record:**

```json
{
  "id": "CH01",
  "name": "Materials & Fomites",
  "short": "Materials",
  "description": "Contaminated equipment, tools, surfaces, and other materials that can carry pathogens.",
  "icon": "🧤"
}
```

**Channel list (D1.3 canonical model):** CH01 Materials & Fomites, CH02 Vehicles (Materials), CH03 Human Transmission (Staff & Visitors), CH04 Insects & Arachnids, CH05 Other Farm Animals, CH06 Wild Animals, CH07 Water Supply, CH08 Feed Supply, CH09 Air Transmission.

**Referenced by:** `step_channel_matrix.json`, `interventions.json` (target_channels), `effectiveness.json` (channel_id).

---

### 3.2 workflow_steps.json

**Purpose:** Master list of workflow steps representing discrete farm operations assessed for biosecurity risk.

**Record count:** 16

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `id` | string | yes | `WS01`–`WS99` | Unique step identifier |
| `name` | string | yes | free text | Concise step title |
| `description` | string | yes | free text | Operational context |
| `category` | string | yes | `animal_flow`, `environment`, `cleaning`, `people`, `logistics`, `surveillance` | Thematic classification |
| `default_likelihood` | integer | yes | 0–5 | Default L slider value |
| `default_exposure` | integer | yes | 0–5 | Default E slider value |
| `default_control_maturity` | integer | yes | 0–5 | Default M slider value |

**Example record:**

```json
{
  "id": "WS01",
  "name": "Animal arrival & intake",
  "description": "Reception, unloading, and initial handling of incoming animals.",
  "category": "animal_flow",
  "default_likelihood": 4,
  "default_exposure": 4,
  "default_control_maturity": 2
}
```

**Referenced by:** `workflow_templates.json` (default_steps), `step_channel_matrix.json` (row keys), `interventions.json` (target_steps).

---

### 3.3 workflow_templates.json

**Purpose:** Maps farm profile (type + production system) to a default set of workflow steps.

**Record count:** 7 (including 1 generic fallback)

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `id` | string | yes | `TPL_*` pattern | Unique template identifier |
| `farm_type` | string | yes | `pig`, `poultry`, `cattle`, `other` | Must match `farmType` select options |
| `production_system` | string | yes | Must match `PROD_SYSTEMS` in `app.js` | See table below |
| `label` | string | yes | free text | Human-readable name |
| `default_steps` | string[] | yes | Array of valid `WS` IDs | Steps included in this template |

**Production systems (from `PROD_SYSTEMS` constant in `app.js`):**

| Farm type | Values |
|-----------|--------|
| `pig` | `farrow-to-finish`, `finishing` |
| `poultry` | `broiler`, `layer` |
| `cattle` | `dairy`, `beef` |
| `other` | `generic` |

**Fallback:** Template `TPL_GENERIC` (farm_type: `other`, production_system: `generic`) is used when no exact match is found.

**Integrity rule:** Every step ID in `default_steps` must exist in `workflow_steps.json`.

**Example record:**

```json
{
  "id": "TPL_PIG_FARROW",
  "farm_type": "pig",
  "production_system": "farrow-to-finish",
  "label": "Pig — Farrow-to-Finish",
  "default_steps": ["WS01","WS02","WS03","WS04","WS05","WS06","WS07","WS08","WS09","WS10","WS11","WS12","WS13","WS14","WS15","WS16"]
}
```

---

### 3.4 step_channel_matrix.json

**Purpose:** Relevance weight matrix linking 16 workflow steps to 9 channels. Determines how step-level risk translates into channel-level risk.

**Structure:** A single `matrix` object. Keys are step IDs (`WS01`–`WS16`); values are objects mapping channel IDs (`CH01`–`CH09`) to float weights.

| Property | Type | Required | Allowed values |
|----------|------|----------|----------------|
| Each step key | string | yes (one per step) | Valid `WS` ID |
| Each channel value | number | yes (one per channel per step) | 0.0–1.0 |

**Weight interpretation:**
- `0.0` = no relevance (step has nothing to do with this channel)
- `0.5` = moderate relevance
- `1.0` = maximum relevance (step is the primary pathway for this channel)

**Completeness rule:** Every step in `workflow_steps.json` must have a row; every row must have all 9 channel values.

**Example row:**

```json
"WS01": {
  "CH01": 0.5, "CH02": 0.9, "CH03": 0.4, "CH04": 0.1, "CH05": 1.0,
  "CH06": 0.2, "CH07": 0.1, "CH08": 0.1, "CH09": 0.3
}
```

---

### 3.5 interventions.json

**Purpose:** Library of biosecurity interventions and their taxonomy.

**Structure:** Three top-level arrays: `_meta`, `families` (22 items), `interventions` (33 items).

#### Families schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | yes | `FAM01`–`FAM22` |
| `name` | string | yes | Family name |
| `group` | string | yes | One of 7 thematic groups: `People & operations`, `Cleaning, disinfection & decontamination`, `Environment & infrastructure`, `Animal/stock flow`, `Logistics & transport`, `Surveillance, verification & response`, `External interface` |

#### Interventions schema

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `id` | string | yes | `INT01`–`INT99` | Unique identifier |
| `name` | string | yes | free text | Intervention name |
| `description` | string | yes | free text | What the measure involves |
| `families` | string[] | yes | Array of `FAM` IDs | Tagged to 1+ intervention families |
| `target_steps` | string[] | yes | Array of `WS` IDs | Workflow steps this intervention addresses |
| `target_channels` | string[] | yes | Array of `CH` IDs | Channels this intervention addresses |
| `effort` | string | yes | `low`, `medium`, `high` | Implementation difficulty |
| `effort_detail` | string | yes | free text | Brief explanation of effort |
| `prerequisites` | string[] | yes (can be `[]`) | free text items | What must be in place first |
| `is_hefarm_tech` | boolean | yes | `true` or `false` | HE-FARM validated technology? |
| `monitoring` | string[] | yes | free text items | What to check to verify the measure works |

**Effort classification:**
- **Low:** Can be implemented within days with minimal cost
- **Medium:** Requires weeks of planning, moderate investment, or staff training
- **High:** Requires significant capital investment, infrastructure changes, or specialist installation

**HE-FARM technologies** (`is_hefarm_tech: true`), grouped by function:
- **Disinfection:** INT03 (COUNTERFOG SDR-F05A+), INT31 (Biosecure disinfection hall), INT26 (Vehicle decontamination station)
- **Diagnostics:** INT32 (BIAFTS bioaerosol fast sampler), INT33 (Multiplex serology MuSe panel), INT34 (Portable low-cost ORP test equipment)
- **Risk modelling:** INT30 (HE-FARM biosecurity scoring app)

**Example record:**

```json
{
  "id": "INT03",
  "name": "COUNTERFOG aerosolised disinfection system",
  "description": "HE-FARM validated technology: automated fogging device for rapid decontamination of enclosed spaces.",
  "families": ["FAM07", "FAM05", "FAM09"],
  "target_steps": ["WS07", "WS13", "WS03"],
  "target_channels": ["CH09", "CH01", "CH02"],
  "effort": "high",
  "effort_detail": "Capital investment €8,705/device + €478/yr operational; 30 min/run",
  "prerequisites": ["Enclosed space suitable for fogging", "Operator training on device", "Animals removed during operation"],
  "is_hefarm_tech": true,
  "monitoring": ["Surface swab sampling post-treatment", "Air quality measurement post-treatment", "Device maintenance log", "Compare pre/post microbial counts"]
}
```

---

### 3.6 effectiveness.json

**Purpose:** Evidence-based pathogen reduction ranges for intervention–channel combinations.

**Record count:** 36

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `id` | string | yes | `EFF01`–`EFF99` | Unique record identifier |
| `intervention_id` | string | yes | Valid `INT` ID | Links to interventions.json |
| `channel_id` | string | yes | Valid `CH` ID | Links to channels.json |
| `reduction_low` | number | yes | 0.0–1.0 | Low-end reduction (worst case) |
| `reduction_base` | number | yes | 0.0–1.0 | Base reduction (typical) |
| `reduction_high` | number | yes | 0.0–1.0 | High-end reduction (best case) |
| `evidence_strength` | string | yes | `low`, `moderate`, `high` | Quality of evidence |
| `source` | string | yes | Citation text | Primary evidence source |

**Unit:** Proportional reduction. A value of `0.50` means 50% reduction in pathogen load on the targeted channel. Not the same as log reduction (1-log = 0.90).

**Ordering constraint:** `reduction_low` ≤ `reduction_base` ≤ `reduction_high`.

**Evidence strength definitions:**
- **high:** HE-FARM validated technology data or high-quality systematic reviews
- **moderate:** Field trials with published results, literature consensus
- **low:** Limited studies, expert opinion, or extrapolation from related pathogens/settings

**Example record:**

```json
{
  "id": "EFF05",
  "intervention_id": "INT03",
  "channel_id": "CH09",
  "reduction_low": 0.60,
  "reduction_base": 0.90,
  "reduction_high": 0.99,
  "evidence_strength": "high",
  "source": "HE-FARM WP3 COUNTERFOG validation: 1-log air reduction demonstrated; D1.3 fogging coefficient 0.99"
}
```

**Default when no records exist:** If an intervention has no matching effectiveness records, the algorithm assigns conservative defaults: low = 0.05, base = 0.15, high = 0.30, source = "Expert estimate (no validation data available)".

---

### 3.7 transport_rates.json

**Purpose:** Quantitative transport rates from the D1.3 biosecurity assessment framework, with mitigation measure coefficients.

**Structure:** Three top-level objects: `rates` (53 items), `channel_averages` (9 entries), `mitigations` (95 items: 61 from D1.3 + 34 from HE-FARM technologies).

#### Transport rate records

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `channel_id` | string | yes | Valid `CH` ID | Links to channels.json |
| `ref` | string | yes | D1.3 reference (e.g., "1.1") | Reference number from D1.3 |
| `propagation_medium` | string | yes | free text | Name of the propagation medium |
| `transport_rate` | number | yes | 0.0–1.0 | Probability of pathogen transport via this medium |

#### Channel averages

Object mapping channel IDs to pre-computed mean transport rates:

```json
{
  "CH01": 0.65, "CH02": 0.26, "CH03": 0.57, "CH04": 0.46,
  "CH05": 0.62, "CH06": 0.66, "CH07": 0.95, "CH08": 0.57, "CH09": 0.60
}
```

#### Mitigation measure records

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `channel_id` | string | yes | Valid `CH` ID | Links to channels.json |
| `measure` | string | yes | free text | Name of the mitigation measure |
| `coefficient` | number | yes | 0.0–1.0 | Proportion of transport reduced when measure is applied |
| `source` | string | no | e.g., "D1.3", "HE-FARM D3.3" | Origin of the measure (D1.3 for conventional, HE-FARM D2.2/D3.3/D4.8 for technology measures) |

**Source:** HE-FARM D1.3 — Software Tool for Assessment of Biosecurity in F2F (Universidad de Alcalá / Counterfog, 2023); supplemented with 7 HE-FARM technology measures (34 channel-level entries) from D2.2, D3.3, and D4.8. HE-FARM technologies are treated as distinct measures with coefficients reflecting their novel performance, which exceeds that of equivalent conventional D1.3 measures.

---

### 3.8 intervention_measure_mapping.json

**Purpose:** Explicit mapping from each intervention × channel pair to the mitigation measures (D1.3 + HE-FARM) defined in `transport_rates.json`. This file bridges the gap between the app's intervention library and the transport rate mitigation coefficients, providing full traceability for how each intervention's impact on a channel is quantified. The measure pool consists of 61 D1.3 measures plus 7 HE-FARM technology measures; HE-FARM technologies map to themselves with coefficients reflecting their validated, higher-than-conventional performance.

**Record count:** 92 (55 direct mappings with `fallback=false`, 37 fallback mappings with `fallback=true`). The 55 direct mappings include 30 D1.3 conventional measure matches and 25 HE-FARM technology self-references.

| Field | Type | Required | Allowed values | Description |
|-------|------|----------|----------------|-------------|
| `intervention_id` | string | yes | Valid `INT` ID | Links to interventions.json |
| `channel_id` | string | yes | Valid `CH` ID | Links to channels.json |
| `mapped_measures` | string[] | yes | Measure names from transport_rates.json mitigations (D1.3 or HE-FARM) | Matching mitigation measure name(s) |
| `coeffs` | number[] | yes | Array of 0.0-1.0 values | Coefficient per mapped measure |
| `applied_coefficient` | number | yes | 0.0-1.0 | Final coefficient used (max of coeffs for direct; from effectiveness.reduction_high for fallback) |
| `fallback` | boolean | yes | `true` or `false` | Whether the mapping uses a fallback heuristic |
| `rationale` | string | yes | free text | Explanation of how the mapping was determined |

**Example record (direct mapping):**

```json
{
  "intervention_id": "INT01",
  "channel_id": "CH01",
  "mapped_measures": ["Foot bath"],
  "coeffs": [0.95],
  "applied_coefficient": 0.95,
  "fallback": false,
  "rationale": "Boot dip = foot bath"
}
```

**Example record (fallback mapping):**

```json
{
  "intervention_id": "INT08",
  "channel_id": "CH04",
  "mapped_measures": [],
  "coeffs": [],
  "applied_coefficient": 0.50,
  "fallback": true,
  "rationale": "No direct D1.3 measure match; using effectiveness.reduction_high as proxy"
}
```

**Example record (HE-FARM technology self-mapping):**

```json
{
  "intervention_id": "INT03",
  "channel_id": "CH09",
  "mapped_measures": ["COUNTERFOG nano-aerosolisation"],
  "coeffs": [0.95],
  "applied_coefficient": 0.95,
  "fallback": false,
  "rationale": "HE-FARM technology: nano-aerosolisation exceeds traditional air disinfection (D1.3: 0.80); D3.3 trial data: 90% air reduction"
}
```

**Selection rules:**

- **Direct — D1.3 (`fallback=false`):** The intervention has a clear semantic match to one or more D1.3 mitigation measures for that channel. The `applied_coefficient` is the maximum of the matched measure coefficients from `transport_rates.json`.
- **Direct — HE-FARM (`fallback=false`):** The intervention IS an HE-FARM technology and maps to its own eponymous measure in `transport_rates.json`. Coefficients reflect validated performance from D2.2/D3.3/D4.8, typically exceeding equivalent D1.3 conventional measures.
- **Fallback (`fallback=true`):** No direct measure match exists. The `applied_coefficient` is set to the `reduction_high` value from the corresponding record in `effectiveness.json`. The `mapped_measures` and `coeffs` arrays are empty.

**Integrity rules:**
- Every `intervention_id` must exist in `interventions.json`
- Every `channel_id` must exist in `channels.json`
- For `fallback=false` records, every entry in `mapped_measures` must match a `measure` name in `transport_rates.json` mitigations for the same channel
- For `fallback=true` records with `applied_coefficient > 0`, the value should match `effectiveness.json` `reduction_high` for that intervention x channel pair

**Source:** Constructed by mapping HE-FARM intervention definitions to D1.3 mitigation measures and HE-FARM technology measures (transport_rates.json), with fallback to Dataset 3 effectiveness values. HE-FARM technology coefficients: D3.3 for COUNTERFOG/Biosecure hall (disinfection trials); D2.2 for BIAFTS/MuSe/ORP (diagnostic tools, conservative 0.10); D4.8 for scoring app (decision-support, conservative 0.10).

---

### 3.9 mrsa_params.json

**Purpose:** Pre-computed economics parameters for the MRSA demonstrator module (Advisor mode).

**Top-level structure:**

| Key | Type | Description |
|-----|------|-------------|
| `pathogen` | string | `"MRSA"` |
| `pathogen_note` | string | Explanation that MRSA is a demonstrator |
| `epidemiology` | object | DALY per case (p2.5/median/p97.5) by country |
| `cost_of_illness` | object | CoI per case (EUR) by country, PPP-adjusted |
| `intervention_device` | object | COUNTERFOG cost parameters (investment, operational, maintenance, runtime, discount rate, time horizon) |
| `farm_scenarios` | object | Small/medium/large (devices, workers) |
| `discounted_costs_5yr` | object | Pre-computed 5-year costs: intervention, comparator, incremental — by farm size |
| `dose_response` | object | Exponential model parameters (ID50, k) |
| `efficacy` | object | Surface/air reduction factors from trial data |
| `annual_infection_risk` | object | Combined annual risk for control/intervention arms, low/high scenarios |
| `cba_results_eu_5yr_discounted` | object | CBA results: incremental_benefit, incremental_cost, net_benefit, bcr — by scenario × farm size |
| `cua_results_eu_5yr_discounted` | object | CUA results: incremental_daly, incremental_cost, icer — by scenario × farm size |
| `cost_effectiveness_thresholds` | object | WHO-CHOICE GDP-based thresholds (lower/upper) by country |
| `limitations` | string[] | 7 documented limitations |

**Key numerical parameters:**

| Parameter | Value | Source |
|-----------|-------|--------|
| COUNTERFOG investment | €8,705/device | SJT estimates (D3.3) |
| COUNTERFOG operational | €328.50/year | SJT estimates |
| Comparator operational | €657/year | Conventional cleaning estimate |
| Discount rate | 3% | Standard health economic practice |
| Time horizon | 5 years | D3.3 workbook |
| ID₅₀ | 100,000 CFU | Conservative, surrogate microbes |
| Surface reduction | 90% (0.10 residual) | HE-FARM WP3 trials |
| Air reduction | 90% (0.10 residual) | HE-FARM WP3 trials |
| DALY/case (EU avg) | 5.81 (median) | Cassini et al. 2018 |
| CoI (EU avg) | €30,564 | Hirabayashi 2024, PPP-adjusted |

**Pre-computed results (EU average, exponential model):**

| Scenario | Size | BCR | ICER (EUR/DALY) | Net benefit (EUR) |
|----------|------|-----|------------------|-------------------|
| Low risk | Small | 6.44 | 3,104 | 42,736 |
| Low risk | Medium | 6.44 | 3,104 | 85,471 |
| Low risk | Large | 12.87 | 1,552 | 466,671 |
| High risk | Small | 6.58 | 395 | 43,879 |
| High risk | Medium | 6.58 | 395 | 87,759 |
| High risk | Large | 13.16 | 197 | 478,108 |

**Source:** HE-FARM D3.3 workbook (`HE-FARM_3_10_DALY_20260225.xlsx`). See DOCUMENTATION.md Section 3.7 for full provenance.

---

## 4. Algorithms

All algorithms are implemented in `app.js`. Each section below provides: purpose, formula, code function name, and a worked numerical example.

### 4.1 FMEA-lite Step Risk Scoring

**Function:** `computeStepRisks(steps)`

**Purpose:** Prioritise workflow steps by risk.

**Formula:**

```
Risk_raw = L × E × (SLIDER_MAX + 1 - M)
Risk_normalised = round( (Risk_raw / MAX_RISK) × 100 )
```

**Constants:**
- `SLIDER_MAX` = 5
- `MAX_RISK` = 5 × 5 × (5 + 1) = 150

**Classification:**
- `CRITICAL_FRACTION` = 0.25 — top 25% of steps by risk score are marked "Critical"
- 25th–50th percentile = "Elevated"
- Bottom 50% = "Moderate"

**Worked example:**

A step with L=4, E=4, M=2:
```
Risk_raw = 4 × 4 × (5 + 1 - 2) = 4 × 4 × 4 = 64
Risk_normalised = round(64 / 150 × 100) = 43
```
A step with L=5, E=5, M=0:
```
Risk_raw = 5 × 5 × 6 = 150
Risk_normalised = 100 (maximum)
```
A step with L=3, E=2, M=5:
```
Risk_raw = 3 × 2 × 1 = 6
Risk_normalised = round(6 / 150 × 100) = 4
```

---

### 4.2 Channel Risk Scoring

**Function:** `computeChannelRisks(stepRisks, matrix, channels)`

**Purpose:** Translate step-level risks into the 9-channel framework.

**Formula:**

```
Risk_channel(c) = SUM over all steps s: Risk_raw(s) × Relevance(s, c)
```

where `Relevance(s, c)` is the weight from `step_channel_matrix.json` (range 0.0–1.0).

The function also tracks the top 5 "driver" steps per channel (sorted by contribution magnitude).

**Worked example:**

Given 3 steps with the following raw risks and relevance to CH05 (Other Farm Animals):

| Step | Risk_raw | Relevance to CH05 | Contribution |
|------|----------|--------------------|--------------|
| WS01 | 64 | 1.0 | 64.0 |
| WS02 | 48 | 0.9 | 43.2 |
| WS05 | 30 | 0.1 | 3.0 |

```
Risk_channel(CH05) = 64.0 + 43.2 + 3.0 = 110 (rounded)
```

**Note:** Channel risk uses **raw** (un-normalised) step risk to preserve absolute magnitude.

---

### 4.3 Intervention Recommendation Engine

**Function:** `computeInterventionRecommendations(stepRisks, channelRisks, existingPractices)`

**Purpose:** Select, rank, and bundle interventions based on the user's risk profile.

#### Stage 1: Candidate Selection

```
topStepIds = top max(3, ceil(N_steps × 0.25)) steps by riskScore
topChannelIds = top 4 channels by risk
```

An intervention is included if it targets **at least one** top step OR top channel.

#### Stage 2: Efficacy Aggregation

For each candidate intervention, retrieve matching records from `effectiveness.json`:

```
If records exist:
  avgLow  = mean(reduction_low across matched records)
  avgBase = mean(reduction_base across matched records)
  avgHigh = mean(reduction_high across matched records)

If no records:
  avgLow = 0.05, avgBase = 0.15, avgHigh = 0.30
  source = "Expert estimate (no validation data available)"
```

#### Stage 3: Scoring

```
stepMagnitude    = SUM of Risk_raw for each top step that this intervention targets
channelMagnitude = SUM of Risk_channel for each top channel that this intervention targets
totalMagnitude   = stepMagnitude + (channelMagnitude × 0.5)

transportWeight  = 0.5 + average(D1.3 transport rate for each targeted channel)
benefitProxy     = avgBase × totalMagnitude × transportWeight

effortScore = { low: 1, medium: 2, high: 3 }

score = benefitProxy / (effortScore × 0.7)
```

**Design notes:**
- The `transportWeight` factor (range ~0.5–1.5) gives higher priority to interventions targeting channels with higher D1.3 transport rates
- The 0.5 weighting on channel magnitude prevents double-counting (channel risk is itself derived from step risks)
- The 0.7 denominator coefficient gives effort a meaningful but not dominant influence

#### Stage 4: Bundle Assignment

| Bundle | Condition | Intent |
|--------|-----------|--------|
| **Quick Wins** | `effortScore <= 1` AND `avgBase >= 0.15` | Low effort + decent efficacy |
| **High Impact** | `avgBase >= 0.50` | Strong efficacy regardless of effort |
| **Balanced** | All others | Best benefit/effort trade-off |

#### Existing Practices Mapping

The following checkbox values (Screen 1) map to intervention IDs:

| Checkbox value | Intervention ID |
|---------------|----------------|
| `boot_dip` | INT01 |
| `ppe_change` | INT02 |
| `aiao` | INT04 |
| `quarantine` | INT05 |
| `vehicle_cd` | INT06 |
| `visitor_log` | INT07 |
| `water_treat` | INT11 |
| `pest_control` | INT27 |
| `env_monitoring` | INT16 |
| `digital_records` | INT19 |

Matched interventions are flagged `alreadyInPlace: true` and displayed with an "Already in place" badge.

---

### 4.4 Transport Rate Impact

**Functions:** `computeTransportImpact(selectedIntvIds)`, `adjustChannelRisks(channelRisks, transportImpact)`, `backPropagateToSteps(stepRisks, transportImpact, matrix)`

**Purpose:** Quantify the predicted impact of selected interventions on D1.3 transport rates, adjust channel risk scores, and propagate reductions back to step risk scores.

**Coefficient source (v0.2.1):** Coefficients now come from `intervention_measure_mapping.json` rather than being derived at runtime. Each intervention x channel pair has a pre-computed `applied_coefficient` that is either a direct D1.3 mitigation coefficient (`fallback=false`) or a fallback from `effectiveness.reduction_high` (`fallback=true`). See Section 3.8 for the mapping schema.

#### Stage 1: Channel transport rate adjustment

```
For each channel c:
  coefficients = [applied_coefficient(i, c) from intervention_measure_mapping.json
                  for each selected intervention i with a mapping on c]
  If coefficients is not empty:
    residual = Π(1 − coefficient_j) for j = 1..n
    adjustedRate = channelAverage(c) × residual
    reduction = 1 − residual
```

**Multiplicative residual rule:** Combined reduction is capped at 99% (zero residual risk is unrealistic). Each intervention reduces the *remaining* risk.

**Worked example:** CH01 (Materials, baseRate=0.65), two interventions with applied_coefficient 0.80 and 0.60:
```
residual = (1 − 0.80) × (1 − 0.60) = 0.20 × 0.40 = 0.08
adjustedRate = 0.65 × 0.08 = 0.052
reduction = 92%
```

#### Stage 2: Channel risk adjustment

**Function:** `adjustChannelRisks(channelRisks, transportImpact)`

Applies the residual from Stage 1 directly to channel risk scores:

```
For each channel c where transportImpact has a residual:
  R_channel_adj(c) = R_channel_base(c) × residual(c)
```

**Worked example:** If the Materials channel (CH01) has a base risk score of 328, and the selected interventions yield a combined residual of 0.02:
```
R_channel_adj(CH01) = 328 × 0.02 = 7
```

This gives an absolute measure of the channel risk after interventions, complementing the percentage reduction shown in the transport rate bars.

#### Stage 3: Back-propagation to step risk

```
For each step s:
  weightedReduction = Σ[relevance(s,c) × channelReduction(c)] / Σ[relevance(s,c)]
  adjustedRiskScore = riskScore(s) × (1 − weightedReduction)
```

**Worked example:** Step WS01 with relevance CH01=0.5, CH02=0.9. Channel reductions: CH01=0.92, CH02=0.60:
```
weightedReduction = (0.5 × 0.92 + 0.9 × 0.60) / (0.5 + 0.9) = (0.46 + 0.54) / 1.4 = 0.714
adjustedRisk = 43 × (1 − 0.714) = 12.3 → 12
```

---

### 4.5 Economics Module

**Function:** `computeEconomics(farmSize, scenario, mrsaParams)`

**Purpose:** Provide indicative CBA/CUA results for the MRSA demonstrator.

**This is a lookup function**, not a computation. All CBA and CUA results are pre-computed in `mrsa_params.json` (from the HE-FARM D3.3 workbook).

**Inputs:** `farmSize` (small/medium/large), `scenario` (low_risk/high_risk), `country` (for threshold selection)

**Outputs:**

| Field | Source | Description |
|-------|--------|-------------|
| `incrementalBenefit` | `cba_results[scenario][farmSize].incremental_benefit` | Avoided CoI (EUR) |
| `incrementalCost` | `cba_results[scenario][farmSize].incremental_cost` | Extra cost (EUR) |
| `netBenefit` | `cba_results[scenario][farmSize].net_benefit` | Benefit minus cost |
| `bcr` | `cba_results[scenario][farmSize].bcr` | Benefit-Cost Ratio |
| `incrementalDALY` | `cua_results[scenario][farmSize].incremental_daly` | DALYs averted |
| `icer` | `cua_results[scenario][farmSize].icer` | EUR per DALY averted |
| `isCostEffective` | `icer < threshold.lower` | Boolean verdict |

**Threshold logic:**
- `icer < threshold.lower` → "Cost-effective"
- `bcr >= 2.0` → "Strongly cost-effective"
- `bcr >= 1.0` → "Cost-effective"
- `bcr < 1.0` → "Not cost-effective at these parameters"

For full methodology see DOCUMENTATION.md Section 4.4 and HE-FARM D3.3.

---

## 5. Assumptions and Units

| Concept | Definition | Range/Unit |
|---------|-----------|------------|
| **Slider scales** | Likelihood (L), Exposure (E), Control Maturity (M) | 0–5 integer |
| **Step risk score** | Normalised FMEA-lite output | 0–100 (dimensionless) |
| **Channel risk score** | Weighted sum of raw step risks | Unbounded (typically 0–1000+) |
| **Efficacy / reduction** | Proportional pathogen reduction | 0.0–1.0 (0.50 = 50% reduction) |
| **Effort** | Categorical implementation difficulty | `low`, `medium`, `high` |
| **Evidence strength** | Quality of evidence for efficacy values | `low`, `moderate`, `high` |
| **Economics currency** | All monetary values | EUR |
| **Discount rate** | For 5-year present value calculations | 3% per annum |
| **Time horizon** | Economics evaluation period | 5 years |
| **Farm workers** | Used to scale infection risk in economics | Small=5, Medium=10, Large=50 |

**Important note on reduction units:** The effectiveness library uses **proportional reduction** (0.0–1.0), NOT log reduction. A value of 0.90 means 90% reduction (equivalent to 1-log). A value of 0.50 means 50% reduction. This distinction is critical when adding new efficacy data.

---

## 6. Evidence Traceability

### Metadata blocks

Every JSON data file has a `_meta` object containing:
- `description` — what the file contains
- `version` — data version (currently "0.2.1")
- `source` — primary source(s) for the data

### Source fields in records

- **effectiveness.json:** Each record has a `source` field with a citation string (e.g., "HE-FARM WP3 COUNTERFOG validation: 1-log air reduction demonstrated (Dataset 3)")
- **mrsa_params.json:** Top-level `source` in `_meta`, plus `source` fields in `epidemiology`, `cost_of_illness`, `efficacy`, and `dose_response` sub-objects

### How sources appear in the UI

- **Intervention cards** (Screen 3): The first source from matched effectiveness records is shown in the "Why this?" section
- **Exported report:** All unique sources from selected interventions are listed in the "Evidence Citations" section
- **Economics module** (Screen 4): Sources are referenced in the limitations section

### Versioning expectations

When updating data:
- Increment the `version` field in `_meta`
- Update `source` fields to reflect new data provenance
- Document the change in a changelog (currently informal; recommend formalising)

For the full provenance narrative see DOCUMENTATION.md Section 3.

---

## 7. Updating Content

### 7.1 Adding a New Intervention

1. **Add to `data/interventions.json`** → `interventions` array:

```json
{
  "id": "INT31",
  "name": "Your new intervention",
  "description": "What it does and why it matters for biosecurity.",
  "families": ["FAM01"],
  "target_steps": ["WS09"],
  "target_channels": ["CH03", "CH04"],
  "effort": "low",
  "effort_detail": "Brief implementation description",
  "prerequisites": [],
  "is_hefarm_tech": false,
  "monitoring": ["Check item 1", "Check item 2"]
}
```

2. **Add to `data/effectiveness.json`** → `records` array (one record per channel):

```json
{
  "id": "EFF31",
  "intervention_id": "INT31",
  "channel_id": "CH03",
  "reduction_low": 0.10,
  "reduction_base": 0.25,
  "reduction_high": 0.45,
  "evidence_strength": "moderate",
  "source": "Author (year); description of evidence"
}
```

3. **Verify:** All IDs in `target_steps`, `target_channels`, and `families` must reference existing records. `reduction_low` ≤ `reduction_base` ≤ `reduction_high`.

### 7.2 Adding a New Effectiveness Record

Add a new object to the `records` array in `effectiveness.json`. An intervention can have **multiple** records (one per channel). They will be averaged during efficacy aggregation.

### 7.3 Adding a New Workflow Template

1. **Add to `data/workflow_templates.json`:**

```json
{
  "id": "TPL_POULTRY_FREE",
  "farm_type": "poultry",
  "production_system": "free-range",
  "label": "Poultry — Free Range",
  "default_steps": ["WS01", "WS03", "WS05", ...]
}
```

2. **Update `PROD_SYSTEMS` in `app.js`** (line ~102–107) to add the new production system option:

```javascript
poultry: [
  { value: 'broiler', label: 'Broiler' },
  { value: 'layer', label: 'Layer / Egg Production' },
  { value: 'free-range', label: 'Free Range' }   // ← add here
],
```

3. **Verify:** All step IDs in `default_steps` must exist in `workflow_steps.json`.

### 7.4 Modifying the Step-Channel Matrix

Edit weights in `data/step_channel_matrix.json`. Changes affect channel risk scores directly.

**Guidance:**
- Increase a weight to make a step more relevant to a channel
- Decrease to reduce its influence
- After changes, test with sample farm profiles to verify channel rankings are sensible

### 7.5 Adding a New Pathogen Demonstrator

To add an alternative to the MRSA economics module:

1. **Create a new JSON file** (e.g., `data/salmonella_params.json`) following the same schema as `mrsa_params.json`
2. **Update `app.js`:**
   - Add to `loadAllData()` to load the new file
   - Modify `computeEconomics()` to accept a pathogen parameter
   - Add a pathogen selector to the economics UI
3. **Update `index.html`:** Add a dropdown or radio button for pathogen selection on Screen 4

### 7.6 Adding a Country/Region

To add support for a new country in the economics module:

1. In `mrsa_params.json`, add country entries in:
   - `epidemiology.daly_per_case`
   - `cost_of_illness`
   - `cost_effectiveness_thresholds.who_choice_gdp_based`
2. Update the country dropdown in `index.html` (`<select id="country">`)
3. Optionally recompute CBA/CUA results for the new country using the D3.3 workbook methodology

### 7.7 QA Checklist When Updating Data

Before deploying updated data files, verify:

- [ ] All intervention IDs (`INT*`) are unique and sequential
- [ ] All effectiveness records reference existing intervention and channel IDs
- [ ] All template default_steps reference existing workflow step IDs
- [ ] `reduction_low ≤ reduction_base ≤ reduction_high` for all effectiveness records
- [ ] All reduction values are in range 0.0–1.0
- [ ] All slider defaults are in range 0–5
- [ ] Step-channel matrix has entries for all 16 steps × 9 channels
- [ ] All weights in the matrix are in range 0.0–1.0
- [ ] Transport rates are in range 0.0–1.0 and mitigation coefficients are in range 0.0–1.0
- [ ] `intervention_measure_mapping.json` has exactly 80 records
- [ ] All `fallback=false` records have `mapped_measures` entries that match mitigation measure names in `transport_rates.json` for the corresponding channel
- [ ] All `fallback=true` records with `applied_coefficient > 0` have values matching `effectiveness.json` `reduction_high` for the same intervention x channel pair
- [ ] No duplicate IDs within any file
- [ ] `_meta.version` has been incremented

---

## 8. Testing and Validation

### Current status

The prototype (v0.1.0) has no automated tests. Validation is manual.

### Manual Validation Checklist

**Cross-reference integrity:**
- [ ] Every step ID referenced in templates exists in `workflow_steps.json`
- [ ] Every step ID referenced in interventions exists in `workflow_steps.json`
- [ ] Every channel ID referenced in interventions exists in `channels.json`
- [ ] Every channel ID referenced in effectiveness exists in `channels.json`
- [ ] Every intervention ID referenced in effectiveness exists in `interventions.json`
- [ ] Matrix has rows for all steps and columns for all channels

**Algorithm spot-checks:**
- [ ] Compute FMEA-lite risk for a known step manually; compare with tool output
- [ ] Compute channel risk for one channel manually; compare with tool output
- [ ] Verify an intervention's efficacy display matches the effectiveness.json data
- [ ] Verify bundle assignment for a few interventions against the documented thresholds
- [ ] Verify transport rate impact: select interventions → check multiplicative residual calculation
- [ ] Verify back-propagation: compare adjusted step risks against manual calculation

**Report generation:**
- [ ] Generate report with selected interventions → verify all sections present
- [ ] Generate report without selecting interventions → verify top-5 fallback works
- [ ] Generate report in Advisor mode → verify economics section appears
- [ ] Print/save as PDF → verify formatting, no screen controls visible

### Recommended Future Testing

- **JSON schema validation:** Define JSON Schema for each data file; validate on load or in CI
- **Algorithmic unit tests:** Test `computeStepRisks()`, `computeChannelRisks()`, `computeInterventionRecommendations()` with known inputs
- **UI smoke tests:** Automate navigation through all 4 screens with Playwright or Cypress
- **Regression tests:** After data updates, re-run a standard set of farm profiles and compare outputs to baseline

---

## 9. Accessibility and Usability

### Semantic HTML

- All form controls use native `<input>`, `<select>`, `<button>`, `<label>` elements
- Expandable sections use `<details>` / `<summary>` for keyboard-accessible collapsibles
- Heading hierarchy: `<h1>` (app title), `<h2>` (screen titles), `<h3>` (sections)

### Responsive design

- CSS uses `max-width` containers and flexible grids
- Form elements stack vertically on narrow screens
- Tested for mobile, tablet, and desktop viewports

### Print support

- `@media print` rules in `styles.css` hide all interactive controls (`.no-print`, `nav`, `main`)
- The `#printReport` section is shown only during print
- Report uses A4-friendly typography (11pt body, 8pt disclaimer)
- Page break hints via `page-break-inside: avoid`

### Colour usage

- Risk levels use colour **and** text/position: red = Critical, orange = Elevated, green = Moderate
- Effort badges use colour and text labels
- Measure tags use colour to distinguish source: **blue** = D1.3 conventional measures, **orange** = HE-FARM technology measures, **grey dashed** = fallback estimates
- Focus states use 3px box-shadow outline in primary colour

### Keyboard navigation

- All controls are standard HTML elements (natively keyboard-navigable)
- Tab order follows DOM order (top-to-bottom, left-to-right)
- Sliders respond to arrow keys

### Known gaps

- No explicit `aria-label` attributes on range sliders (they use adjacent text labels)
- No skip-to-content link
- No dark mode support
- No `prefers-reduced-motion` support for transitions

---

## 10. Deployment

### Requirements

Any HTTP server capable of serving static files. **No build step required.**

### Local development

```bash
cd /path/to/HEFARM
python3 -m http.server 8000
# Open http://localhost:8000
```

Alternatively: `npx serve .`, `php -S localhost:8000`, or any other static server.

### Static hosting

The tool can be deployed to any static hosting platform:
- **GitHub Pages** — push to a repository and enable Pages
- **Netlify / Vercel** — connect repository for automatic deployment
- **Apache / Nginx** — copy files to document root
- **USB / local distribution** — bundle as a folder; users run their own HTTP server

### Important: CORS restriction

Opening `index.html` directly as a `file://` URL will fail because `fetch()` requests to load JSON files are blocked by browser CORS policies. **Always use an HTTP server.**

### Offline capability

Once loaded over HTTP, the tool works fully offline. For truly offline distribution (e.g., USB), users must run a local HTTP server. A future enhancement could add a Service Worker for offline caching.

---

## 11. Integration Hooks

### Dataset 3 (WP3 validation data)

**Current state:** `effectiveness.json` contains 36 records with efficacy data. HE-FARM technology records (EFF05–EFF07, EFF26, EFF31–EFF36) reference HE-FARM consortium publications; conventional intervention records reference published literature. The `reduction_high` values incorporate D1.3 mitigation coefficients where available.

**Integration:** Replace preliminary estimates with full WP3 validation results as they become available. Each new trial result maps to an effectiveness record (intervention_id + channel_id + reduction range + source).

### Dataset 4 (Predictive tool)

**Current state:** The intervention recommendation engine uses a simplified benefit-proxy scoring approach.

**Integration:** The full Dataset 4 predictive logic could replace `computeInterventionRecommendations()` in `app.js`. The current function serves as a scaffold with the same input/output interface.

### HE-FARM platform embedding

The tool is a self-contained static SPA that can be:
- Embedded in an `<iframe>` on the HE-FARM project website
- Linked to directly from training materials
- Integrated with the HE-FARM app via deep links

### Multi-language support

**Current state:** All user-visible strings are inline in `index.html` and `app.js`.

**Recommended approach:**
1. Extract strings to a `data/strings_en.json` file
2. Add a language selector to the UI
3. Load the appropriate strings file at init
4. Data file display names (intervention names, channel names, etc.) would need translation files

### LocalStorage extensions

**Current state:** Basic auto-save of farm profile, active steps, and selected interventions.

**Possible extensions:**
- Save/load multiple named sessions
- Export/import session as JSON file
- Session versioning (detect outdated saved sessions after data updates)

---

## 12. License and Attribution

### Project funding

This tool was developed as part of the **HE-FARM project** (Healthy Environmental-Friendly and Resilient Farm to Fork), funded by the European Union's Horizon Europe Research and Innovation Program under **Grant Agreement No. 101084097**.

### Data licenses

| Dataset | License | Source |
|---------|---------|--------|
| HE-FARM Dataset 3 (WP3 validation) | CC BY-SA | HE-FARM consortium |
| HE-FARM D2.2 (Technology use & training) | Project deliverable | HE-FARM consortium (UAH/Counterfog, UNIVET, CSIC) |
| DALY estimates (Cassini et al.) | Published data | *The Lancet Infectious Diseases* 19(1), 2019 |
| MRSA economics (D3.3) | Project deliverable | University of Veterinary Medicine Budapest |
| 9-channel model (D1.3) | Project deliverable | Universidad de Alcalá / Counterfog |

### Key references

- Cassini, A. et al. (2019). Attributable deaths and disability-adjusted life-years caused by infections with antibiotic-resistant bacteria in the EU and the European Economic Area in 2015: a population-level modelling analysis. *The Lancet Infectious Diseases*, 19(1), 56–66.
- HE-FARM D1.3 (2023). Software tool for assessment of biosecurity in F2F. Universidad de Alcalá / Counterfog.
- HE-FARM D2.2 (2026). Use and training procedures and manuals. HE-FARM consortium (UAH/Counterfog, UNIVET, CSIC).
- HE-FARM D3.3 (2026). General Evaluation of Economic Viability of Biosecurity Measures & Technologies. University of Veterinary Medicine Budapest.
- Máriáss, B. (2025). Csirketelepek mikrobiológiai veszélyelemzése. MSc thesis, MATE Budapest.

For the complete reference list see DOCUMENTATION.md Section 9.

### Code

- Pure vanilla JavaScript — no third-party libraries or dependencies to license
- The application code is part of HE-FARM project deliverables

### Contributors

- HE-FARM Consortium (2022–2026)
- University of Veterinary Medicine Budapest (WP3, D3.3 economics)
- Universidad de Alcalá / Counterfog (WP1, D1.3 software tool)
- MATE Budapest (MSc thesis contributing FMEA methodology)

---

*HE-FARM — Holistic and Evidence-based Farm Assessment of Resilience against Microbes*
*Project funded by the European Union*
