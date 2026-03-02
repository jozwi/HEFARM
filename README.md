# HE-FARM D4.8 — Biosecurity Intervention Wizard

**Deliverable D4.8:** Guidelines and training materials for interventions, supporting disease prevention.

A lightweight, static, client-side web application providing an interactive decision-support wizard for farm operators and veterinary advisors.

## Quick Start

```bash
# Serve locally (required for JSON loading via fetch)
cd /path/to/this/folder
python3 -m http.server 8000

# Open in browser
open http://localhost:8000
```

> **Note:** Opening `index.html` directly as a `file://` URL will fail due to browser CORS restrictions on `fetch()`. Always use a local HTTP server.

## File Structure

```
/
├── index.html                  # Main application (all 4 screens + print report)
├── styles.css                  # Stylesheet (responsive, print-friendly)
├── app.js                      # Application logic, algorithms, rendering
├── README.md                   # This file
└── data/
    ├── channels.json           # 9 D1.3 biosecurity transmission channels
    ├── workflow_steps.json     # Master list of workflow steps
    ├── workflow_templates.json # Farm type → default workflow step mappings
    ├── step_channel_matrix.json# Step × Channel relevance weights [0..1]
    ├── interventions.json      # 33 interventions + 22 family taxonomy
    ├── effectiveness.json      # Reduction ranges per intervention × channel
    ├── transport_rates.json    # D1.3 transport rates + mitigation coefficients
    └── mrsa_params.json        # MRSA demonstrator economics parameters
```

## How It Works

### User Flow

1. **Screen 1 — Farm Profile** (~60 seconds): Select farm type, production system, size, existing practices, and user mode (Operator / Advisor).
2. **Screen 2 — Workflow & Risk** (~2-3 minutes): Review the auto-assembled workflow. Adjust Likelihood, Exposure, and Control Maturity sliders per step. View FMEA-lite risk scores and top risk channels.
3. **Screen 3 — Interventions**: Browse recommended intervention bundles (Quick Wins, High Impact, Balanced). Select interventions for your plan. See the estimated transport rate impact preview with before/after bars.
4. **Screen 4 — Advanced** (Advisor mode only): Channel-based bar chart with transport rates, detailed table with before/after columns, and optional MRSA economic evaluation (CBA + CUA).

### Algorithms

#### A. FMEA-lite Step Risk

```
Risk_step = L × E × (MaxM + 1 - M)
```

- `L` = Likelihood (0–5)
- `E` = Exposure (0–5)
- `M` = Control Maturity (0–5, higher = better controls)
- `MaxM` = 5, so the inversion term ranges from 1 (best controls) to 6 (no controls)
- Maximum possible score = 5 × 5 × 6 = 150
- Normalised to 0–100 for display

#### B. Channel Risk

```
Risk_channel(c) = Σ_steps( Risk_step(s) × Relevance(s, c) )
```

Where `Relevance(s, c)` is from `step_channel_matrix.json`, values in [0..1].

#### C. Intervention Ranking

1. **Candidate selection:** Interventions targeting top-risk steps or top-risk channels.
2. **Efficacy aggregation:** Mean of matched effectiveness records (low/base/high ranges).
3. **Benefit proxy:** `avgBaseReduction × riskMagnitude × transportWeight` (from step + channel risks, weighted by D1.3 transport rates).
4. **Scoring:** `benefitProxy / (effortPenalty × 0.7)`.
5. **Bundle assignment:** Quick Wins (low effort + moderate benefit), High Impact (highest benefit), Balanced (remainder).

#### D. Economics (MRSA Demonstrator)

Pre-computed 5-year discounted CBA and CUA results from `mrsa_params.json`:
- **CBA:** Incremental cost, avoided Cost-of-Illness, net benefit, Benefit-Cost Ratio.
- **CUA:** Incremental DALYs averted, ICER (€/DALY), compared against WHO-CHOICE GDP-based thresholds.

#### E. Transport Rate Impact (D1.3)

Quantitative impact of selected interventions using D1.3 transport rates:
- **Base rate:** Average transport rate per channel (from `transport_rates.json`).
- **Adjusted rate:** `baseRate × Π(1 − coeff_i)` where coefficients come from `reduction_high` values in effectiveness records.
- **Multiplicative residual rule:** Multiple interventions on the same channel are combined as `residual = Π(1 − coeff_i)`, ensuring total reduction never exceeds 99%.
- **Back-propagation:** Channel reductions are propagated back to step risk using the step-channel relevance matrix.

### 9 D1.3 Transmission Channels

| ID | Channel | Description |
|----|---------|-------------|
| CH01 | Materials & Fomites | Contaminated surfaces, tools, equipment |
| CH02 | Vehicles (Materials) | Transport vehicles, tyres, fabrics |
| CH03 | Human Transmission | Staff, visitors, skin, hair, PPE |
| CH04 | Insects & Arachnids | Flies, fleas, mosquitoes, mites, ticks |
| CH05 | Other Farm Animals | Dogs, cats, domestic birds, incoming stock |
| CH06 | Wild Animals | Rodents, wild birds, boars, deer, foxes |
| CH07 | Water Supply | Drinking water, cleaning water |
| CH08 | Feed Supply | Pasture, hay, grain, pellet feed |
| CH09 | Air Transmission | Aerosols, dust, ventilation pathways |

## Editing the Data Libraries

### Adding a New Intervention

1. Open `data/interventions.json`.
2. Add a new object to the `interventions` array with a unique `INT__` ID.
3. Ensure `target_channels` uses D1.3 channel IDs (CH01–CH09).
4. Add corresponding effectiveness records in `data/effectiveness.json`.
5. Optionally add matching entries in `data/transport_rates.json` mitigations array.

### Tuning the Step × Channel Matrix

Open `data/step_channel_matrix.json`. Each key is a workflow step ID, and values are relevance weights (0.0 to 1.0) for each of the 9 D1.3 channels. Increase a weight to make that step more relevant to that channel's risk calculation.

### Adding a New Workflow Template

Open `data/workflow_templates.json`. Add a new template object with a unique `id`, the `farm_type` and `production_system` values that must match the UI dropdowns, and a `default_steps` array of step IDs.

To add new production systems to the UI dropdowns, also update the `PROD_SYSTEMS` object in `app.js`.

### Swapping MRSA Parameters or Adding a New Demonstrator

The economics module reads all parameters from `data/mrsa_params.json`. To change the MRSA parameters:
- Edit cost values, efficacy, dose-response parameters, or scenario results.
- All CBA/CUA results are pre-computed in the JSON; update them if you change input parameters.

To add a different pathogen demonstrator:
- Create a new JSON file (e.g., `data/salmonella_params.json`).
- Follow the same schema as `mrsa_params.json`.
- Update `app.js` to load the new file and add a pathogen selector in the UI.

## Design Principles

- **No backend required:** Pure static files, works offline once loaded.
- **Explainable:** No magic scores. Separate lenses for priority, effectiveness, and economics.
- **Evidence-traceable:** Every default value has a `source` field.
- **Uncertainty visible:** Low/base/high ranges for efficacy and economic outputs.
- **Two modes:** Operator (simplified) and Advisor (full channel breakdown + economics).
- **Print-friendly:** Browser print-to-PDF generates a structured report with key decisions.

## TODO / Integration Hooks

- Effectiveness library should be populated with full WP3 validation data.
- Additional pathogen demonstrators can be added following the MRSA template.
- Full Dataset 4 predictive tool integration (currently uses simplified logic).
- Multi-language support for training materials.

## Technology

- **Zero dependencies:** Vanilla HTML/CSS/JS
- **Browser compatibility:** Modern browsers (Chrome, Firefox, Safari, Edge)
- **Size:** < 250 KB total including all JSON data
- **License:** Part of HE-FARM project deliverables

---

*HE-FARM — Holistic and Evidence-based Farm Assessment of Resilience against Microbes*
*Project funded by the European Union*
