/**
 * HE-FARM D4.8 — Biosecurity Intervention Wizard
 * ================================================
 * Lightweight, static, client-side decision-support tool.
 * No external dependencies. Vanilla JS.
 *
 * Architecture:
 *   - DATA: loaded from /data/*.json at init
 *   - STATE: single state object tracking user inputs & computed results
 *   - ALGORITHMS: FMEA-lite, channel risk, intervention ranking, economics
 *   - RENDER: functions that populate the DOM from state
 *
 * All algorithms are documented inline with formulas.
 */

/* ===========================================================================
   0. CONSTANTS
   =========================================================================== */

/** Maximum value for sliders (Likelihood, Exposure, Control Maturity). */
const SLIDER_MAX = 5;

/** Top fraction of steps considered "critical". */
const CRITICAL_FRACTION = 0.25;

/** Number of top channels / interventions to highlight. */
const TOP_N = 5;

/* ===========================================================================
   1. DATA LOADING
   =========================================================================== */

const DATA = {
  channels: null,
  workflowSteps: null,
  workflowTemplates: null,
  stepChannelMatrix: null,
  interventions: null,
  effectiveness: null,
  mrsaParams: null,
  transportRates: null,
  measureMapping: null,
};

async function loadJSON(path) {
  const resp = await fetch(path);
  if (!resp.ok) throw new Error(`Failed to load ${path}: ${resp.status}`);
  return resp.json();
}

async function loadAllData() {
  const [ch, ws, wt, scm, intv, eff, mrsa, tr, imm] = await Promise.all([
    loadJSON('data/channels.json'),
    loadJSON('data/workflow_steps.json'),
    loadJSON('data/workflow_templates.json'),
    loadJSON('data/step_channel_matrix.json'),
    loadJSON('data/interventions.json'),
    loadJSON('data/effectiveness.json'),
    loadJSON('data/mrsa_params.json'),
    loadJSON('data/transport_rates.json'),
    loadJSON('data/intervention_measure_mapping.json'),
  ]);
  DATA.channels = ch.channels;
  DATA.workflowSteps = ws.steps;
  DATA.workflowTemplates = wt.templates;
  DATA.stepChannelMatrix = scm.matrix;
  DATA.interventions = intv.interventions;
  DATA.families = intv.families;
  DATA.effectiveness = eff.records;
  DATA.mrsaParams = mrsa;
  DATA.transportRates = tr;
  DATA.measureMapping = imm.mappings;
}

/* ===========================================================================
   2. APPLICATION STATE
   =========================================================================== */

const STATE = {
  // Screen 1
  farmName: '',
  farmType: '',
  prodSystem: '',
  farmSize: '',
  country: 'eu_average',
  existingPractices: [],
  userMode: 'operator', // 'operator' | 'advisor'

  // Screen 2
  activeSteps: [],          // [{id, name, description, L, E, M, riskScore}]
  stepRisks: [],            // sorted by risk desc
  channelRisks: [],         // [{id, name, risk, drivers:[]}]

  // Screen 3
  rankedInterventions: [],  // [{...intervention, score, efficacyAgg, whyText, bundle}]
  selectedInterventions: new Set(),
  activeBundle: 'quick',
  transportImpact: [],       // [{channelId, channelName, baseRate, adjustedRate, reduction, interventionsApplied}]
  adjustedStepRisks: [],     // [{...step, adjustedRiskScore, riskReduction}]
  adjustedChannelRisks: [],  // [{...channelRisk, adjustedScore, residual, reduction}]

  // Screen 4 (advisor)
  econScenario: 'low_risk',
  econResults: null,
};

/* ===========================================================================
   3. PRODUCTION SYSTEM OPTIONS
   =========================================================================== */

const PROD_SYSTEMS = {
  pig:     [{ value: 'farrow-to-finish', label: 'Farrow-to-Finish' }, { value: 'finishing', label: 'Finishing Unit' }],
  poultry: [{ value: 'broiler', label: 'Broiler' }, { value: 'layer', label: 'Layer / Egg Production' }],
  cattle:  [{ value: 'dairy', label: 'Dairy' }, { value: 'beef', label: 'Beef Finishing' }],
  other:   [{ value: 'generic', label: 'Generic Livestock' }],
};

/* ===========================================================================
   4. ALGORITHMS
   =========================================================================== */

/**
 * A) FMEA-lite step risk scoring
 *
 * For each step s with:
 *   L_s = likelihood (0..5), E_s = exposure (0..5), M_s = control maturity (0..5, higher = better)
 *
 * Risk_step = L * E * (SLIDER_MAX + 1 - M)
 *
 * Rationale: higher L and E increase risk; higher M (better controls) decreases risk.
 * The term (SLIDER_MAX + 1 - M) inverts the maturity scale so that M=0 gives max=6 and M=5 gives min=1.
 * Maximum possible score = 5 * 5 * 6 = 150.
 */
function computeStepRisks(steps) {
  const MAX_RISK = SLIDER_MAX * SLIDER_MAX * (SLIDER_MAX + 1); // 150
  return steps.map(s => {
    const raw = s.L * s.E * (SLIDER_MAX + 1 - s.M);
    const normalised = Math.round((raw / MAX_RISK) * 100);
    return { ...s, riskRaw: raw, riskScore: normalised };
  }).sort((a, b) => b.riskScore - a.riskScore);
}

/**
 * B) Channel-based risk scoring
 *
 * risk_channel(c) = SUM_over_steps( risk_step(s) * relevance(s, c) )
 *
 * Where relevance(s,c) comes from step_channel_matrix.json (values in [0..1]).
 * We also track which steps drive each channel's risk.
 */
function computeChannelRisks(stepRisks, matrix, channels) {
  return channels.map(ch => {
    let risk = 0;
    const drivers = [];
    for (const s of stepRisks) {
      const w = (matrix[s.id] && matrix[s.id][ch.id]) || 0;
      const contribution = s.riskRaw * w;
      risk += contribution;
      if (contribution > 0) {
        drivers.push({ stepId: s.id, stepName: s.name, contribution, weight: w });
      }
    }
    drivers.sort((a, b) => b.contribution - a.contribution);
    return { ...ch, risk: Math.round(risk), drivers: drivers.slice(0, 5) };
  }).sort((a, b) => b.risk - a.risk);
}

/**
 * C) Intervention recommendation engine
 *
 * 1. Candidate selection: interventions that target top-risk steps or top-risk channels.
 * 2. Predicted efficacy: from effectiveness library, aggregate (mean) reduction ranges per intervention.
 * 3. Scoring: benefitProxy = avgBaseReduction * riskMagnitude - effortPenalty
 * 4. Bundle assignment by heuristic.
 */
function computeInterventionRecommendations(stepRisks, channelRisks, existingPractices) {
  const topStepIds = new Set(stepRisks.slice(0, Math.max(3, Math.ceil(stepRisks.length * CRITICAL_FRACTION))).map(s => s.id));
  const topChannelIds = new Set(channelRisks.slice(0, 4).map(c => c.id));

  // Map existing practices to intervention IDs that are already in place
  const existingMap = {
    boot_dip: 'INT01', ppe_change: 'INT02', aiao: 'INT04',
    quarantine: 'INT05', vehicle_cd: 'INT06', visitor_log: 'INT07',
    water_treat: 'INT11', pest_control: 'INT27', env_monitoring: 'INT16',
    digital_records: 'INT19',
  };
  const alreadyInPlace = new Set(existingPractices.map(p => existingMap[p]).filter(Boolean));

  // Build effectiveness lookup: intervention_id -> [{channel_id, low, base, high, source, evidence_strength}]
  const effMap = {};
  for (const rec of DATA.effectiveness) {
    if (!effMap[rec.intervention_id]) effMap[rec.intervention_id] = [];
    effMap[rec.intervention_id].push(rec);
  }

  const effortScore = { low: 1, medium: 2, high: 3 };

  const ranked = DATA.interventions.map(intv => {
    // Relevance: does this intervention target top steps or channels?
    const targetedSteps = intv.target_steps.filter(s => topStepIds.has(s));
    const targetedChannels = intv.target_channels.filter(c => topChannelIds.has(c));
    const relevance = targetedSteps.length + targetedChannels.length;

    if (relevance === 0) return null; // skip irrelevant interventions

    // Efficacy aggregation
    const effRecords = effMap[intv.id] || [];
    let avgLow = 0, avgBase = 0, avgHigh = 0;
    const sources = [];
    if (effRecords.length > 0) {
      for (const r of effRecords) {
        avgLow += r.reduction_low;
        avgBase += r.reduction_base;
        avgHigh += r.reduction_high;
        sources.push(r.source);
      }
      avgLow /= effRecords.length;
      avgBase /= effRecords.length;
      avgHigh /= effRecords.length;
    } else {
      // No data: assign conservative defaults
      avgLow = 0.05; avgBase = 0.15; avgHigh = 0.30;
      sources.push('Expert estimate (no validation data available)');
    }

    // Risk magnitude of targeted steps/channels
    const stepMagnitude = targetedSteps.reduce((sum, sid) => {
      const found = stepRisks.find(s => s.id === sid);
      return sum + (found ? found.riskRaw : 0);
    }, 0);
    const channelMagnitude = targetedChannels.reduce((sum, cid) => {
      const found = channelRisks.find(c => c.id === cid);
      return sum + (found ? found.risk : 0);
    }, 0);
    const totalMagnitude = stepMagnitude + channelMagnitude * 0.5;

    // Transport rate weighting: channels with higher transport rates get more weight
    // Uses mapping coefficients where available for a more accurate weight
    let transportWeight = 1.0;
    if (DATA.transportRates && DATA.transportRates.channel_averages) {
      const avgTR = targetedChannels.reduce((sum, cid) => {
        return sum + (DATA.transportRates.channel_averages[cid] || 0.5);
      }, 0) / Math.max(targetedChannels.length, 1);

      // Boost weight by average mapping coefficient (how much this intervention can reduce)
      let mappingBoost = 0;
      if (DATA.measureMapping) {
        const mappingCoeffs = targetedChannels.map(cid => {
          const key = `${intv.id}_${cid}`;
          const m = DATA.measureMapping.find(r => r.intervention_id === intv.id && r.channel_id === cid);
          return m ? m.applied_coefficient : 0;
        }).filter(c => c > 0);
        if (mappingCoeffs.length > 0) {
          mappingBoost = mappingCoeffs.reduce((s, c) => s + c, 0) / mappingCoeffs.length;
        }
      }

      transportWeight = 0.5 + avgTR + mappingBoost * 0.3; // range ~0.5–1.8
    }

    // Benefit proxy = expected reduction * risk magnitude * transport weight
    const benefitProxy = avgBase * totalMagnitude * transportWeight;
    // Effort penalty
    const effort = effortScore[intv.effort] || 2;
    // Final score (higher = better)
    const score = benefitProxy / (effort * 0.7);

    // "Why this?" explanation
    const stepNames = targetedSteps.map(sid => {
      const s = stepRisks.find(x => x.id === sid);
      return s ? s.name : sid;
    });
    const channelNames = targetedChannels.map(cid => {
      const c = channelRisks.find(x => x.id === cid);
      return c ? c.name : cid;
    });
    const whyText = `Targets your high-risk step${stepNames.length !== 1 ? 's' : ''}: ${stepNames.join(', ') || 'N/A'} and channel${channelNames.length !== 1 ? 's' : ''}: ${channelNames.join(', ') || 'N/A'}.`;

    return {
      ...intv,
      score,
      relevance,
      efficacy: { low: avgLow, base: avgBase, high: avgHigh },
      sources: [...new Set(sources)],
      whyText,
      alreadyInPlace: alreadyInPlace.has(intv.id),
      targetedStepNames: stepNames,
      targetedChannelNames: channelNames,
    };
  }).filter(Boolean).sort((a, b) => b.score - a.score);

  // Assign bundles
  for (const item of ranked) {
    const e = effortScore[item.effort] || 2;
    if (e <= 1 && item.efficacy.base >= 0.15) {
      item.bundle = 'quick';
    } else if (item.efficacy.base >= 0.5) {
      item.bundle = 'impact';
    } else {
      item.bundle = 'balanced';
    }
  }

  return ranked;
}

/**
 * D) Economics module (MRSA demonstrator)
 *
 * Uses pre-computed CBA and CUA results from mrsa_params.json.
 * Allows scenario (low/high risk) and farm size selection.
 * Presents: incremental cost, incremental benefit (CoI), net benefit, BCR, ICER, DALYs.
 */
function computeEconomics(farmSize, scenario, mrsaParams) {
  const cba = mrsaParams.cba_results_eu_5yr_discounted[scenario]?.[farmSize];
  const cua = mrsaParams.cua_results_eu_5yr_discounted[scenario]?.[farmSize];
  const costs = mrsaParams.discounted_costs_5yr;
  const thresholds = mrsaParams.cost_effectiveness_thresholds.who_choice_gdp_based;

  if (!cba || !cua) return null;

  // Determine country-specific threshold
  const countryKey = STATE.country || 'eu_average';
  const threshold = thresholds[countryKey] || thresholds.eu_average;

  return {
    scenario,
    farmSize,
    intervention: mrsaParams.intervention_device.name,
    comparator: mrsaParams.intervention_device.comparator,
    timeHorizon: mrsaParams.intervention_device.time_horizon_years,
    discountRate: mrsaParams.intervention_device.discount_rate,
    currency: mrsaParams.intervention_device.currency,
    // CBA
    incrementalBenefit: cba.incremental_benefit,
    incrementalCost: cba.incremental_cost,
    netBenefit: cba.net_benefit,
    bcr: cba.bcr,
    // CUA
    incrementalDALY: cua.incremental_daly,
    icer: cua.icer,
    // Threshold
    threshold_lower: threshold.lower,
    threshold_upper: threshold.upper,
    isCostEffective: cua.icer < threshold.lower,
    // Costs breakdown
    interventionCost: costs.intervention[farmSize],
    comparatorCost: costs.comparator[farmSize],
  };
}

/**
 * E) Transport rate impact analysis
 *
 * Computes the quantitative impact of selected interventions on each D1.3 channel
 * using the explicit intervention-to-measure mapping (intervention_measure_mapping.json)
 * and the multiplicative residual combination rule.
 *
 * For each channel c:
 *   baseRate = channel_averages[c.id]     (from transport_rates.json)
 *   For each selected intervention targeting c:
 *     coeff = applied_coefficient from intervention_measure_mapping.json
 *             (D1.3 mitigation coefficient if fallback=false,
 *              effectiveness.reduction_high if fallback=true,
 *              0 if no mapping exists)
 *   residual = Π(1 − coeff_i)             (multiplicative combination)
 *   totalReduction = 1 − residual
 *   adjustedRate = baseRate × residual
 *
 * The multiplicative rule prevents reductions from exceeding 99%.
 */
function computeTransportImpact(selectedIntvIds) {
  if (!DATA.transportRates) return [];

  const channelAvg = DATA.transportRates.channel_averages;
  const channels = DATA.channels;

  // Build mapping lookup: "INT01_CH01" -> mapping record
  const mappingLookup = {};
  if (DATA.measureMapping) {
    for (const rec of DATA.measureMapping) {
      const key = `${rec.intervention_id}_${rec.channel_id}`;
      mappingLookup[key] = rec;
    }
  }

  // Fallback: effectiveness lookup for cases where no mapping record exists
  const effLookup = {};
  for (const rec of DATA.effectiveness) {
    const key = `${rec.intervention_id}_${rec.channel_id}`;
    effLookup[key] = rec;
  }

  // Get full intervention objects for selected IDs
  const selectedIntvs = DATA.interventions.filter(i => selectedIntvIds.has(i.id));

  return channels.map(ch => {
    const baseRate = channelAvg[ch.id] || 0;
    const applicableCoeffs = [];
    const interventionsApplied = [];

    for (const intv of selectedIntvs) {
      // Does this intervention target this channel?
      if (!intv.target_channels.includes(ch.id)) continue;

      const key = `${intv.id}_${ch.id}`;
      const mapping = mappingLookup[key];

      let coeff = 0;
      let mappedMeasures = [];
      let isFallback = true;

      if (mapping) {
        // Use explicit mapping coefficient
        coeff = mapping.applied_coefficient;
        mappedMeasures = mapping.mapped_measures || [];
        isFallback = mapping.fallback;
      } else {
        // No mapping record: try effectiveness as last resort
        const effRec = effLookup[key];
        if (effRec) {
          coeff = effRec.reduction_high;
        }
      }

      if (coeff > 0) {
        applicableCoeffs.push(coeff);
        interventionsApplied.push({
          id: intv.id,
          name: intv.name,
          coefficient: coeff,
          mappedMeasures,
          fallback: isFallback,
          isHefarmTech: !!intv.is_hefarm_tech,
        });
      }
    }

    // Multiplicative residual combination: residual = Π(1 − coeff_i)
    const residual = applicableCoeffs.reduce((prod, coeff) => prod * (1 - coeff), 1.0);
    const totalReduction = 1 - residual;
    const adjustedRate = baseRate * residual;

    return {
      channelId: ch.id,
      channelName: ch.name,
      channelShort: ch.short,
      baseRate,
      adjustedRate: Math.round(adjustedRate * 1000) / 1000,
      residual: Math.round(residual * 1000) / 1000,
      reduction: Math.round(totalReduction * 1000) / 1000,
      interventionsApplied,
    };
  });
}

/**
 * E2) Adjust channel-level risk scores using transport rate residuals
 *
 * R_channel_adj(c) = R_channel_base(c) × residual(c)
 *
 * This applies the multiplicative residual from selected interventions
 * directly to the channel risk scores computed in step B.
 * The FMEA-lite step risks and the step-channel matrix are NOT changed.
 */
function adjustChannelRisks(channelRisks, transportImpact) {
  if (transportImpact.length === 0) return [];

  // Build residual lookup: channelId -> residual
  const residualMap = {};
  for (const ti of transportImpact) {
    residualMap[ti.channelId] = ti.residual;
  }

  return channelRisks.map(cr => {
    const residual = residualMap[cr.id] !== undefined ? residualMap[cr.id] : 1;
    const adjustedScore = Math.round(cr.risk * residual);
    return {
      ...cr,
      adjustedScore: Math.max(adjustedScore, residual < 1 ? 1 : adjustedScore),
      residual,
      reduction: Math.min(Math.round((1 - residual) * 100), 99),
    };
  });
}

/**
 * F) Back-propagate channel reductions to step risk
 *
 * adjustedStepRisk(s) = stepRisk(s) × (1 − weightedReduction(s))
 *
 * where weightedReduction(s) = Σ[relevance(s,c) × channelReduction(c)] / Σ[relevance(s,c)]
 *
 * This produces an adjusted step risk score reflecting the impact of selected interventions.
 */
function backPropagateToSteps(stepRisks, transportImpact, matrix) {
  if (transportImpact.length === 0) return [];

  // Build reduction lookup: channelId -> reduction fraction
  const reductionMap = {};
  for (const ti of transportImpact) {
    reductionMap[ti.channelId] = ti.reduction;
  }

  return stepRisks.map(s => {
    const weights = matrix[s.id] || {};
    let weightedReductionSum = 0;
    let totalWeight = 0;

    for (const [chId, relevance] of Object.entries(weights)) {
      if (relevance > 0) {
        weightedReductionSum += relevance * (reductionMap[chId] || 0);
        totalWeight += relevance;
      }
    }

    const weightedReduction = totalWeight > 0 ? weightedReductionSum / totalWeight : 0;
    const cappedReduction = Math.min(weightedReduction, 0.99);
    const adjustedRiskScore = Math.max(Math.round(s.riskScore * (1 - cappedReduction)), cappedReduction > 0 ? 1 : s.riskScore);
    const riskReduction = s.riskScore - adjustedRiskScore;

    return {
      ...s,
      adjustedRiskScore,
      riskReduction,
      weightedReduction: Math.min(Math.round(weightedReduction * 100), 99),
    };
  });
}

/* ===========================================================================
   5. UI RENDERING
   =========================================================================== */

function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

// --- Screen navigation ---
function showScreen(num) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  $(`#screen${num}`).classList.add('active');
  $$('.step-tab').forEach(t => {
    t.classList.toggle('active', parseInt(t.dataset.screen) === num);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function enableTab(num) {
  const tab = $(`.step-tab[data-screen="${num}"]`);
  if (tab) tab.disabled = false;
}

// --- Screen 1: Farm Profile ---
function initScreen1() {
  const farmTypeEl = $('#farmType');
  const prodSystemEl = $('#prodSystem');

  farmTypeEl.addEventListener('change', () => {
    const ft = farmTypeEl.value;
    const opts = PROD_SYSTEMS[ft] || [];
    prodSystemEl.innerHTML = opts.length === 0
      ? '<option value="">— Select farm type first —</option>'
      : opts.map(o => `<option value="${o.value}">${o.label}</option>`).join('');
  });

  $('#btnToScreen2').addEventListener('click', () => {
    // Validate
    if (!farmTypeEl.value || !prodSystemEl.value || !$('#farmSize').value) {
      alert('Please fill in farm type, production system, and size.');
      return;
    }
    // Collect state
    STATE.farmName = $('#farmName').value || 'Unnamed Farm';
    STATE.farmType = farmTypeEl.value;
    STATE.prodSystem = prodSystemEl.value;
    STATE.farmSize = $('#farmSize').value;
    STATE.country = $('#country').value;
    STATE.existingPractices = [...$$('#existingPractices input:checked')].map(cb => cb.value);
    STATE.userMode = $('input[name="userMode"]:checked').value;

    // Assembly workflow from template
    assembleWorkflow();
    renderScreen2();
    enableTab(2);
    showScreen(2);
  });
}

function assembleWorkflow() {
  // Find matching template
  let tpl = DATA.workflowTemplates.find(t =>
    t.farm_type === STATE.farmType && t.production_system === STATE.prodSystem
  );
  if (!tpl) tpl = DATA.workflowTemplates.find(t => t.id === 'TPL_GENERIC');

  STATE.activeSteps = tpl.default_steps.map(stepId => {
    const def = DATA.workflowSteps.find(s => s.id === stepId);
    if (!def) return null;
    return {
      id: def.id,
      name: def.name,
      description: def.description,
      category: def.category,
      L: def.default_likelihood,
      E: def.default_exposure,
      M: def.default_control_maturity,
    };
  }).filter(Boolean);
}

// --- Screen 2: Workflow & Risk ---
function renderScreen2() {
  const container = $('#workflowContainer');
  // Compute risks first
  STATE.stepRisks = computeStepRisks(STATE.activeSteps);
  const cutoff = STATE.stepRisks.length > 0
    ? STATE.stepRisks[Math.ceil(STATE.stepRisks.length * CRITICAL_FRACTION) - 1]?.riskScore ?? 0
    : 0;
  const elevatedCutoff = STATE.stepRisks.length > 0
    ? STATE.stepRisks[Math.ceil(STATE.stepRisks.length * 0.5) - 1]?.riskScore ?? 0
    : 0;

  container.innerHTML = STATE.activeSteps.map((step, idx) => {
    const risk = STATE.stepRisks.find(s => s.id === step.id);
    const score = risk ? risk.riskScore : 0;
    const cls = score >= cutoff && cutoff > 0 ? 'critical' : score >= elevatedCutoff && elevatedCutoff > 0 ? 'elevated' : '';
    return `
      <div class="wf-step ${cls}" data-step-idx="${idx}">
        <div class="wf-step-header">
          <div>
            <span class="wf-step-title">${step.name}</span>
            <span class="wf-step-desc">${step.description}</span>
          </div>
          <span class="wf-step-score">Risk: ${score}/100</span>
        </div>
        <div class="slider-row">
          <div class="slider-group">
            <div class="slider-label-row">
              <label>Likelihood</label>
              <span class="slider-val" id="lVal${idx}">${step.L}</span>
            </div>
            <input type="range" min="0" max="${SLIDER_MAX}" value="${step.L}" data-idx="${idx}" data-dim="L">
          </div>
          <div class="slider-group">
            <div class="slider-label-row">
              <label>Exposure</label>
              <span class="slider-val" id="eVal${idx}">${step.E}</span>
            </div>
            <input type="range" min="0" max="${SLIDER_MAX}" value="${step.E}" data-idx="${idx}" data-dim="E">
          </div>
          <div class="slider-group">
            <div class="slider-label-row">
              <label>Control maturity</label>
              <span class="slider-val" id="mVal${idx}">${step.M}</span>
            </div>
            <input type="range" min="0" max="${SLIDER_MAX}" value="${step.M}" data-idx="${idx}" data-dim="M">
          </div>
        </div>
        <div class="wf-step-actions no-print">
          <button class="btn-remove" data-idx="${idx}">Remove step</button>
        </div>
      </div>
    `;
  }).join('');

  // Slider listeners
  container.querySelectorAll('input[type="range"]').forEach(slider => {
    slider.addEventListener('input', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      const dim = e.target.dataset.dim;
      STATE.activeSteps[idx][dim] = parseInt(e.target.value);
      // Update value display
      const prefix = dim === 'L' ? 'l' : dim === 'E' ? 'e' : 'm';
      $(`#${prefix}Val${idx}`).textContent = e.target.value;
      // Debounced recompute
      clearTimeout(renderScreen2._timer);
      renderScreen2._timer = setTimeout(() => renderScreen2(), 200);
    });
  });

  // Remove buttons
  container.querySelectorAll('.btn-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      STATE.activeSteps.splice(idx, 1);
      renderScreen2();
    });
  });

  // Risk summary panels
  renderCriticalSteps();
  renderChannelPreview();
}

function renderCriticalSteps() {
  const list = $('#criticalStepsList');
  const top = STATE.stepRisks.slice(0, Math.max(3, Math.ceil(STATE.stepRisks.length * CRITICAL_FRACTION)));
  const maxRisk = top[0]?.riskScore || 1;

  list.innerHTML = top.map(s => {
    const cls = s.riskScore >= maxRisk * 0.7 ? 'critical' : s.riskScore >= maxRisk * 0.4 ? 'elevated' : 'moderate';
    return `
      <div class="risk-bar-item">
        <div class="risk-bar-label"><span>${s.name}</span><span>${s.riskScore}/100</span></div>
        <div class="risk-bar-track">
          <div class="risk-bar-fill ${cls}" style="width:${s.riskScore}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderChannelPreview() {
  STATE.channelRisks = computeChannelRisks(STATE.stepRisks, DATA.stepChannelMatrix, DATA.channels);
  const panel = $('#channelPreview');
  const top = STATE.channelRisks.slice(0, TOP_N);
  const maxR = top[0]?.risk || 1;

  panel.innerHTML = top.map(ch => {
    const pct = Math.round((ch.risk / maxR) * 100);
    const cls = pct >= 70 ? 'critical' : pct >= 40 ? 'elevated' : 'moderate';
    return `
      <div class="risk-bar-item">
        <div class="risk-bar-label"><span>${ch.short || ch.name}</span><span>${ch.risk}</span></div>
        <div class="risk-bar-track">
          <div class="risk-bar-fill ${cls}" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

// --- Add step modal ---
function initAddStepModal() {
  const modal = $('#addStepModal');
  const sel = $('#addStepSelect');

  $('#btnAddStep').addEventListener('click', () => {
    const activeIds = new Set(STATE.activeSteps.map(s => s.id));
    const available = DATA.workflowSteps.filter(s => !activeIds.has(s.id));
    sel.innerHTML = available.length === 0
      ? '<option value="">No more steps available</option>'
      : available.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    modal.classList.add('visible');
  });

  $('#addStepCancel').addEventListener('click', () => modal.classList.remove('visible'));

  $('#addStepConfirm').addEventListener('click', () => {
    const stepId = sel.value;
    if (!stepId) { modal.classList.remove('visible'); return; }
    const def = DATA.workflowSteps.find(s => s.id === stepId);
    if (def) {
      STATE.activeSteps.push({
        id: def.id, name: def.name, description: def.description,
        category: def.category,
        L: def.default_likelihood, E: def.default_exposure, M: def.default_control_maturity,
      });
      renderScreen2();
    }
    modal.classList.remove('visible');
  });
}

// --- Screen 2 -> Screen 3 ---
function initScreen2Nav() {
  $('#btnBackTo1').addEventListener('click', () => showScreen(1));
  $('#btnToScreen3').addEventListener('click', () => {
    // Compute interventions
    STATE.rankedInterventions = computeInterventionRecommendations(
      STATE.stepRisks, STATE.channelRisks, STATE.existingPractices
    );
    STATE.selectedInterventions = new Set();
    STATE.activeBundle = 'quick';
    renderScreen3();
    enableTab(3);
    showScreen(3);
  });
}

// --- Screen 3: Interventions ---
function renderScreen3() {
  const list = $('#interventionList');
  const bundle = STATE.activeBundle;

  // Show advisor button?
  const advBtn = $('#btnToScreen4');
  advBtn.style.display = STATE.userMode === 'advisor' ? 'inline-flex' : 'none';

  let items = STATE.rankedInterventions;
  if (bundle !== 'all') {
    items = items.filter(i => i.bundle === bundle);
  }

  if (items.length === 0) {
    list.innerHTML = '<p style="color:var(--clr-text-light);padding:1rem;">No interventions match this bundle filter. Try "All Ranked" to see everything.</p>';
    return;
  }

  list.innerHTML = items.map(intv => {
    const selected = STATE.selectedInterventions.has(intv.id);
    const efLow = Math.round(intv.efficacy.low * 100);
    const efBase = Math.round(intv.efficacy.base * 100);
    const efHigh = Math.round(intv.efficacy.high * 100);

    return `
      <div class="int-card ${selected ? 'selected' : ''} ${intv.is_hefarm_tech ? 'hefarm-tech' : ''}">
        <div class="int-card-header">
          <span class="int-card-title">${intv.name}</span>
          <div class="int-card-badges">
            <span class="effort-badge effort-${intv.effort}">${intv.effort} effort</span>
            ${intv.is_hefarm_tech ? '<span class="tech-badge">HE-FARM Tech</span>' : ''}
            ${intv.alreadyInPlace ? '<span class="effort-badge effort-low">Already in place</span>' : ''}
          </div>
        </div>
        <div class="int-card-body">
          <p>${intv.description}</p>
          <div class="efficacy-range" title="Ranges reflect evidence quality and implementation conditions. Low = worst case, base = typical, high = best case.">
            <span class="efficacy-label">Expected risk reduction (low\u2013base\u2013high): <span class="base">${efLow}%</span> \u2014 <span class="base">${efBase}%</span> \u2014 <span class="base">${efHigh}%</span></span>
            <div class="efficacy-bar-track">
              <div class="efficacy-bar-range" style="left:${efLow}%; width:${efHigh - efLow}%"></div>
              <div class="efficacy-bar-base" style="left:${efBase}%"></div>
            </div>
          </div>
          ${intv.effort_detail ? `<p><strong>Effort:</strong> ${intv.effort_detail}</p>` : ''}
          <div class="int-why"><strong>Why this?</strong> ${intv.whyText} Evidence: ${intv.sources[0] || 'N/A'}</div>
          ${intv.prerequisites.length > 0 ? `<div class="int-prereqs">Prerequisites: ${intv.prerequisites.join('; ')}</div>` : ''}
          <details class="int-monitoring">
            <summary>Monitoring checklist (${intv.monitoring.length} items)</summary>
            <ul>${intv.monitoring.map(m => `<li>${m}</li>`).join('')}</ul>
          </details>
        </div>
        <div class="int-card-footer">
          <button class="btn-select ${selected ? 'active' : ''}" data-intv-id="${intv.id}">
            ${selected ? 'Selected' : 'Select for plan'}
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Select buttons
  list.querySelectorAll('.btn-select').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.intvId;
      if (STATE.selectedInterventions.has(id)) {
        STATE.selectedInterventions.delete(id);
      } else {
        STATE.selectedInterventions.add(id);
      }
      renderScreen3();
    });
  });

  // Compute and render transport impact preview
  renderTransportImpactPreview();
}

/**
 * Render the transport rate impact preview on Screen 3.
 * Shows before/after channel bars and step risk adjustments when interventions are selected.
 */
function renderTransportImpactPreview() {
  const container = $('#interventionImpact');
  if (!container) return;

  if (STATE.selectedInterventions.size === 0) {
    container.style.display = 'none';
    STATE.transportImpact = [];
    STATE.adjustedStepRisks = [];
    STATE.adjustedChannelRisks = [];
    return;
  }

  // Compute transport impact, channel risk adjustment, and step back-propagation
  STATE.transportImpact = computeTransportImpact(STATE.selectedInterventions);
  STATE.adjustedChannelRisks = adjustChannelRisks(STATE.channelRisks, STATE.transportImpact);
  STATE.adjustedStepRisks = backPropagateToSteps(
    STATE.stepRisks, STATE.transportImpact, DATA.stepChannelMatrix
  );

  container.style.display = 'block';

  // Channel impact bars
  const impactBars = $('#channelImpactBars');
  const affectedChannels = STATE.transportImpact.filter(t => t.reduction > 0);

  // Build adjusted channel risk lookup
  const adjChRiskMap = {};
  for (const acr of STATE.adjustedChannelRisks) {
    adjChRiskMap[acr.id] = acr;
  }

  if (affectedChannels.length === 0) {
    impactBars.innerHTML = '<p class="note">No quantitative transport rate data available for the selected intervention\u2013channel combinations.</p>';
  } else {
    impactBars.innerHTML = affectedChannels.map(ch => {
      const basePct = Math.round(ch.baseRate * 100);
      const adjPct = Math.max(Math.round(ch.adjustedRate * 100), ch.reduction > 0 ? 1 : 0);
      const redPct = Math.min(Math.round(ch.reduction * 100), 99);

      // Measure tags for applied interventions
      const measureTags = ch.interventionsApplied.map(ia => {
        const hefarmCls = ia.isHefarmTech ? ' hefarm' : '';
        if (ia.mappedMeasures && ia.mappedMeasures.length > 0) {
          return ia.mappedMeasures.map(m =>
            `<span class="measure-tag${hefarmCls}" title="${ia.name}">${m} (${ia.coefficient.toFixed(2)})</span>`
          ).join('');
        } else if (ia.fallback) {
          return `<span class="measure-tag fallback${hefarmCls}" title="${ia.name} (no HE-FARM D1.3 match)">${ia.name} (${ia.coefficient.toFixed(2)}, est.)</span>`;
        }
        return '';
      }).join('');

      // Channel risk adjustment line
      const acr = adjChRiskMap[ch.channelId];
      const chRiskLine = acr && acr.reduction > 0
        ? `<div class="channel-risk-adj">Channel risk: ${acr.risk} &rarr; ${acr.adjustedScore} <em>(-${acr.reduction}%)</em></div>`
        : '';

      return `
        <div class="impact-bar-item">
          <div class="impact-bar-label">
            <span>${ch.channelShort}</span>
            <span class="impact-reduction">-${redPct}%</span>
          </div>
          <div class="impact-bar-container">
            <div class="impact-bar-before" style="width:${basePct}%"></div>
            <div class="impact-bar-after" style="width:${adjPct}%"></div>
          </div>
          <div class="impact-bar-values">
            <span class="val-before">${basePct}%</span>
            <span class="val-arrow">&rarr;</span>
            <span class="val-after">${adjPct}%</span>
          </div>
          <div class="measure-tags">${measureTags}</div>
          ${chRiskLine}
        </div>
      `;
    }).join('');
  }

  // Step risk impact summary
  const stepSummary = $('#stepImpactSummary');
  const topAffected = STATE.adjustedStepRisks
    .filter(s => s.riskReduction > 0)
    .sort((a, b) => b.riskReduction - a.riskReduction)
    .slice(0, 5);

  if (topAffected.length > 0) {
    stepSummary.innerHTML = `
      <h4>Estimated Step Risk Reduction</h4>
      <div class="step-impact-list">
        ${topAffected.map(s => `
          <div class="step-impact-item">
            <span class="step-name">${s.name}</span>
            <span class="step-reduction">${s.riskScore} &rarr; ${s.adjustedRiskScore} <em>(-${s.riskReduction})</em></span>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    stepSummary.innerHTML = '';
  }
}

function initBundleTabs() {
  $('#bundleTabs').addEventListener('click', (e) => {
    const tab = e.target.closest('.bundle-tab');
    if (!tab) return;
    $$('.bundle-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    STATE.activeBundle = tab.dataset.bundle;
    renderScreen3();
  });
}

function initScreen3Nav() {
  $('#btnBackTo2').addEventListener('click', () => showScreen(2));
  $('#btnExport').addEventListener('click', () => generateReport());

  $('#btnToScreen4').addEventListener('click', () => {
    renderScreen4();
    enableTab(4);
    showScreen(4);
  });
}

// --- Screen 4: Advanced / Advisor ---
function renderScreen4() {
  renderChannelBarChart();
  renderChannelDetailTable();
  renderEconomics();
  renderLimitations();
}

function renderChannelBarChart() {
  const container = $('#channelBarChart');
  const risks = STATE.channelRisks;
  const maxR = risks[0]?.risk || 1;
  const topIds = new Set(risks.slice(0, 3).map(c => c.id));

  container.innerHTML = risks.map(ch => {
    const pct = Math.round((ch.risk / maxR) * 100);
    return `
      <div class="chart-bar-wrapper">
        <span class="chart-bar-value">${ch.risk}</span>
        <div class="chart-bar ${topIds.has(ch.id) ? 'top' : ''}" style="height:${Math.max(pct, 2)}%"></div>
        <span class="chart-bar-label">${ch.short || ch.name}</span>
      </div>
    `;
  }).join('');
}

function renderChannelDetailTable() {
  const container = $('#channelDetailTable');

  // Merge transport rate data with channel risks
  const transportMap = {};
  if (STATE.transportImpact.length > 0) {
    for (const ti of STATE.transportImpact) {
      transportMap[ti.channelId] = ti;
    }
  }

  // Merge adjusted channel risks
  const adjChRiskMap = {};
  if (STATE.adjustedChannelRisks.length > 0) {
    for (const acr of STATE.adjustedChannelRisks) {
      adjChRiskMap[acr.id] = acr;
    }
  }

  const hasTransport = DATA.transportRates && DATA.transportRates.channel_averages;
  const hasAdj = STATE.adjustedChannelRisks.length > 0;

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Channel</th>
          <th>Risk Score</th>
          ${hasAdj ? '<th>Adj. Risk</th><th>Risk Red.</th>' : ''}
          ${hasTransport ? '<th>Transport Rate</th>' : ''}
          ${STATE.transportImpact.length > 0 ? '<th>Adj. Rate</th><th>Rate Red.</th>' : ''}
          <th>Top Drivers</th>
          ${STATE.transportImpact.length > 0 ? '<th>Measures Applied</th>' : ''}
        </tr>
      </thead>
      <tbody>
        ${STATE.channelRisks.map(ch => {
          const ti = transportMap[ch.id];
          const acr = adjChRiskMap[ch.id];
          const baseRate = hasTransport ? (DATA.transportRates.channel_averages[ch.id] || 0) : 0;

          // Build measure list for this channel
          let measuresHtml = '';
          if (ti && ti.interventionsApplied.length > 0) {
            measuresHtml = ti.interventionsApplied.map(ia => {
              const hefarmCls = ia.isHefarmTech ? ' hefarm' : '';
              if (ia.mappedMeasures && ia.mappedMeasures.length > 0) {
                return ia.mappedMeasures.map(m =>
                  `<span class="measure-tag${hefarmCls}">${m}</span>`
                ).join('');
              } else if (ia.fallback) {
                return `<span class="measure-tag fallback${hefarmCls}">${ia.name} (est.)</span>`;
              }
              return '';
            }).join('');
          }

          return `
          <tr>
            <td>${ch.name}</td>
            <td>${ch.risk}</td>
            ${hasAdj && acr ? `<td>${acr.adjustedScore}</td><td class="reduction-cell">${acr.reduction > 0 ? '-' + acr.reduction + '%' : '\u2014'}</td>` : (hasAdj ? '<td>\u2014</td><td>\u2014</td>' : '')}
            ${hasTransport ? `<td>${(baseRate * 100).toFixed(0)}%</td>` : ''}
            ${ti ? `<td>${Math.max((ti.adjustedRate * 100).toFixed(0), ti.reduction > 0 ? 1 : 0)}%</td><td class="reduction-cell">${ti.reduction > 0 ? '-' + Math.min((ti.reduction * 100).toFixed(0), 99) + '%' : '\u2014'}</td>` : (STATE.transportImpact.length > 0 ? '<td>\u2014</td><td>\u2014</td>' : '')}
            <td>${ch.drivers.slice(0, 3).map(d => d.stepName).join(', ') || '\u2014'}</td>
            ${STATE.transportImpact.length > 0 ? `<td>${measuresHtml || '\u2014'}</td>` : ''}
          </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

function renderEconomics() {
  const container = $('#econResults');
  const scenario = $('#econScenario').value || 'low_risk';
  STATE.econScenario = scenario;

  const results = computeEconomics(STATE.farmSize, scenario, DATA.mrsaParams);
  STATE.econResults = results;

  if (!results) {
    container.innerHTML = '<p>Economics data not available for this configuration.</p>';
    return;
  }

  container.innerHTML = `
    <div class="econ-card">
      <h4>Cost-Benefit Analysis (CBA)</h4>
      <div class="econ-metric"><span>Intervention (${results.intervention})</span><span class="value">&euro;${results.interventionCost.toLocaleString()}</span></div>
      <div class="econ-metric"><span>Comparator (${results.comparator})</span><span class="value">&euro;${results.comparatorCost.toLocaleString()}</span></div>
      <div class="econ-metric"><span>Incremental cost</span><span class="value">&euro;${results.incrementalCost.toLocaleString()}</span></div>
      <div class="econ-metric"><span>Incremental benefit (avoided CoI)</span><span class="value">&euro;${results.incrementalBenefit.toLocaleString()}</span></div>
      <div class="econ-metric"><span>Net benefit</span><span class="value">&euro;${results.netBenefit.toLocaleString()}</span></div>
      <div class="econ-metric"><span>Benefit-Cost Ratio</span><span class="value">${results.bcr.toFixed(2)}</span></div>
      <div class="econ-verdict ${results.bcr >= 1 ? 'verdict-positive' : 'verdict-caution'}">
        ${results.bcr >= 2 ? 'Strongly cost-effective (BCR > 2.0)' : results.bcr >= 1 ? 'Cost-effective (BCR > 1.0)' : 'Not cost-effective at these parameters'}
      </div>
    </div>
    <div class="econ-card">
      <h4>Cost-Utility Analysis (CUA)</h4>
      <div class="econ-metric"><span>Incremental DALYs averted</span><span class="value">${results.incrementalDALY.toFixed(2)}</span></div>
      <div class="econ-metric"><span>Incremental cost</span><span class="value">&euro;${results.incrementalCost.toLocaleString()}</span></div>
      <div class="econ-metric"><span>ICER</span><span class="value">&euro;${results.icer.toLocaleString()} / DALY</span></div>
      <div class="econ-metric"><span>WHO-CHOICE threshold (${STATE.country})</span><span class="value">&euro;${results.threshold_lower.toLocaleString()} — ${results.threshold_upper.toLocaleString()}</span></div>
      <div class="econ-verdict ${results.isCostEffective ? 'verdict-positive' : 'verdict-caution'}">
        ${results.isCostEffective
          ? `Cost-effective: ICER (&euro;${results.icer.toLocaleString()}) well below threshold (&euro;${results.threshold_lower.toLocaleString()})`
          : `ICER (&euro;${results.icer.toLocaleString()}) should be compared against local willingness-to-pay thresholds`
        }
      </div>
    </div>
  `;
}

function renderLimitations() {
  const ul = $('#econLimitations');
  ul.innerHTML = DATA.mrsaParams.limitations.map(l => `<li>${l}</li>`).join('');
}

function initScreen4() {
  $('#btnBackTo3').addEventListener('click', () => showScreen(3));
  $('#btnExportAdv').addEventListener('click', () => generateReport(true));
  $('#econScenario').addEventListener('change', () => renderEconomics());
}

// --- Step nav click ---
function initStepNav() {
  $$('.step-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.disabled) return;
      const num = parseInt(tab.dataset.screen);
      if (num === 4 && STATE.channelRisks.length) renderScreen4();
      showScreen(num);
    });
  });
}

/* ===========================================================================
   6. PRINT REPORT GENERATION
   =========================================================================== */

function generateReport(includeEcon = false) {
  // Date
  $('#reportDate').textContent = `Generated: ${new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}`;

  // 1. Farm profile
  $('#reportProfile').innerHTML = `
    <table>
      <tr><th>Farm name</th><td>${STATE.farmName}</td></tr>
      <tr><th>Farm type</th><td>${STATE.farmType}</td></tr>
      <tr><th>Production system</th><td>${STATE.prodSystem}</td></tr>
      <tr><th>Size band</th><td>${STATE.farmSize}</td></tr>
      <tr><th>Country</th><td>${STATE.country.replace('_', ' ')}</td></tr>
      <tr><th>User mode</th><td>${STATE.userMode}</td></tr>
      <tr><th>Existing practices</th><td>${STATE.existingPractices.join(', ') || 'None selected'}</td></tr>
    </table>
  `;

  // 2. Workflow & critical steps
  const topSteps = STATE.stepRisks.slice(0, Math.max(3, Math.ceil(STATE.stepRisks.length * CRITICAL_FRACTION)));
  $('#reportWorkflow').innerHTML = `
    <table>
      <thead><tr><th>Step</th><th>Likelihood</th><th>Exposure</th><th>Control Maturity</th><th>Risk Score</th></tr></thead>
      <tbody>
        ${STATE.stepRisks.map(s => `
          <tr${topSteps.includes(s) ? ' style="font-weight:700;background:#fde8e5;"' : ''}>
            <td>${s.name}</td><td>${s.L}</td><td>${s.E}</td><td>${s.M}</td><td>${s.riskScore}/100</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  // 3. Top channels
  const topChannels = STATE.channelRisks.slice(0, TOP_N);
  $('#reportChannels').innerHTML = `
    <table>
      <thead><tr><th>Channel</th><th>Risk Score</th><th>Top Driver Steps</th></tr></thead>
      <tbody>
        ${topChannels.map(ch => `
          <tr><td>${ch.name}</td><td>${ch.risk}</td><td>${ch.drivers.slice(0, 3).map(d => d.stepName).join(', ')}</td></tr>
        `).join('')}
      </tbody>
    </table>
  `;

  // 3b. Transport rate impact (if interventions selected)
  if (STATE.transportImpact.length > 0) {
    const affected = STATE.transportImpact.filter(t => t.reduction > 0);
    if (affected.length > 0) {
      $('#reportTransportSection').style.display = 'block';

      // Build adjusted channel risk lookup for report
      const adjChRiskMapReport = {};
      for (const acr of STATE.adjustedChannelRisks) {
        adjChRiskMapReport[acr.id] = acr;
      }

      $('#reportTransport').innerHTML = `
        <p>Impact of selected interventions on HE-FARM D1.3 transport channels (multiplicative residual combination rule).
        Coefficients from HE-FARM D1.3 mitigation data; fallback: literature estimates where HE-FARM D1.3 data unavailable.</p>
        <table>
          <thead><tr><th>Channel</th><th>Base Rate</th><th>Adj. Rate</th><th>Rate Red.</th><th>Risk Score</th><th>Adj. Risk</th><th>Measures</th></tr></thead>
          <tbody>
            ${affected.map(t => {
              const acr = adjChRiskMapReport[t.channelId];
              const measureList = t.interventionsApplied.map(ia => {
                if (ia.mappedMeasures && ia.mappedMeasures.length > 0) {
                  return ia.mappedMeasures.join(', ') + ` (${ia.coefficient.toFixed(2)})`;
                }
                return `${ia.name} (${ia.coefficient.toFixed(2)}, est.)`;
              }).join('; ');
              return `
              <tr>
                <td>${t.channelName}</td>
                <td>${(t.baseRate * 100).toFixed(0)}%</td>
                <td>${Math.max((t.adjustedRate * 100).toFixed(0), t.reduction > 0 ? 1 : 0)}%</td>
                <td>-${Math.min((t.reduction * 100).toFixed(0), 99)}%</td>
                <td>${acr ? acr.risk : '\u2014'}</td>
                <td>${acr ? acr.adjustedScore + ' (-' + acr.reduction + '%)' : '\u2014'}</td>
                <td>${measureList || '\u2014'}</td>
              </tr>
            `}).join('')}
          </tbody>
        </table>
      `;
    } else {
      $('#reportTransportSection').style.display = 'none';
    }
  } else {
    $('#reportTransportSection').style.display = 'none';
  }

  // 4. Selected interventions
  const selected = STATE.rankedInterventions.filter(i => STATE.selectedInterventions.has(i.id));
  if (selected.length === 0) {
    // If nothing selected, use top 5
    selected.push(...STATE.rankedInterventions.slice(0, 5));
  }
  $('#reportInterventions').innerHTML = `
    <table>
      <thead><tr><th>Intervention</th><th>Effort</th><th>Efficacy (low/base/high)</th><th>Rationale</th></tr></thead>
      <tbody>
        ${selected.map(i => `
          <tr>
            <td>${i.name}${i.is_hefarm_tech ? ' [HE-FARM]' : ''}</td>
            <td>${i.effort}</td>
            <td>${Math.round(i.efficacy.low*100)}% / ${Math.round(i.efficacy.base*100)}% / ${Math.round(i.efficacy.high*100)}%</td>
            <td>${i.whyText}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  // 5. Economics (advisor only)
  if (includeEcon && STATE.econResults) {
    $('#reportEconSection').style.display = 'block';
    const r = STATE.econResults;
    $('#reportEcon').innerHTML = `
      <p><strong>Pathogen:</strong> MRSA (demonstrator) | <strong>Scenario:</strong> ${r.scenario} | <strong>Farm size:</strong> ${r.farmSize} | <strong>Time horizon:</strong> ${r.timeHorizon} years | <strong>Discount rate:</strong> ${(r.discountRate * 100).toFixed(0)}%</p>
      <table>
        <tr><th>Metric</th><th>Value</th></tr>
        <tr><td>Incremental cost</td><td>&euro;${r.incrementalCost.toLocaleString()}</td></tr>
        <tr><td>Incremental benefit (avoided CoI)</td><td>&euro;${r.incrementalBenefit.toLocaleString()}</td></tr>
        <tr><td>Net benefit</td><td>&euro;${r.netBenefit.toLocaleString()}</td></tr>
        <tr><td>Benefit-Cost Ratio</td><td>${r.bcr.toFixed(2)}</td></tr>
        <tr><td>DALYs averted</td><td>${r.incrementalDALY.toFixed(2)}</td></tr>
        <tr><td>ICER</td><td>&euro;${r.icer.toLocaleString()} / DALY averted</td></tr>
      </table>
      <p><em>Note: MRSA is a demonstrator pathogen. These results illustrate the economic framework methodology. Actual cost-effectiveness depends on local conditions.</em></p>
    `;
  } else {
    $('#reportEconSection').style.display = 'none';
  }

  // Monitoring checklist
  $('#reportMonitoring').innerHTML = `
    <ul>
      ${selected.flatMap(i => i.monitoring.map(m => `<li><strong>${i.name}:</strong> ${m}</li>`)).join('')}
    </ul>
  `;

  // Citations
  const allSources = [...new Set(selected.flatMap(i => i.sources))];
  $('#reportCitations').innerHTML = `
    <ul>
      ${allSources.map(s => `<li>${s}</li>`).join('')}
    </ul>
  `;

  // Trigger print
  setTimeout(() => window.print(), 100);
}

/* ===========================================================================
   7. LOCAL STORAGE PERSISTENCE (optional)
   =========================================================================== */

function saveState() {
  try {
    const toSave = {
      farmName: STATE.farmName, farmType: STATE.farmType,
      prodSystem: STATE.prodSystem, farmSize: STATE.farmSize,
      country: STATE.country, existingPractices: STATE.existingPractices,
      userMode: STATE.userMode,
      activeSteps: STATE.activeSteps,
      selectedInterventions: [...STATE.selectedInterventions],
    };
    localStorage.setItem('hefarm_d48_state', JSON.stringify(toSave));
  } catch (e) { /* storage not available */ }
}

function loadState() {
  try {
    const saved = localStorage.getItem('hefarm_d48_state');
    if (!saved) return false;
    const s = JSON.parse(saved);
    Object.assign(STATE, s);
    if (Array.isArray(s.selectedInterventions)) {
      STATE.selectedInterventions = new Set(s.selectedInterventions);
    }
    return true;
  } catch (e) { return false; }
}

/* ===========================================================================
   8. INITIALISATION
   =========================================================================== */

async function init() {
  try {
    await loadAllData();
  } catch (e) {
    document.body.innerHTML = `<div style="padding:2rem;color:red;"><h2>Data Loading Error</h2><p>${e.message}</p><p>Make sure you are serving the app from a web server (e.g. <code>python3 -m http.server</code>) and not opening index.html directly as a file.</p></div>`;
    return;
  }

  initScreen1();
  initAddStepModal();
  initScreen2Nav();
  initBundleTabs();
  initScreen3Nav();
  initScreen4();
  initStepNav();

  // Auto-save on changes (debounced)
  const observer = new MutationObserver(() => {
    clearTimeout(init._saveTimer);
    init._saveTimer = setTimeout(saveState, 2000);
  });
  observer.observe($('#appMain'), { childList: true, subtree: true, attributes: true });

  showScreen(1);
}

document.addEventListener('DOMContentLoaded', init);
