/**
 * VERA Multi-Domain Decision Training Dataset Generator
 *
 * Generates diverse, realistic multi-criteria decision scenarios across 8 domains
 * (Cloud Architecture, Supply Chain, Engineering Hiring, Cybersecurity, M&A/Finance,
 * Healthcare Tech, Product Roadmap, Sustainability) and executes the deterministic
 * decision engine to produce labeled feature vectors for ML training & evaluation.
 *
 * Targets:
 * - isOptimalChoice (binary 0/1): Whether the alternative was the verified optimal choice
 *   given overall score, risk profile, downside resilience, and evidence balance.
 * - outcomeQualityScore (continuous 0-100): Calibrated real-world outcome quality score.
 */

import { executeDecisionEngine } from '../services/decisionEngine.js';
import { extractAlternativeFeatures } from './featureExtractor.js';

const DOMAIN_TEMPLATES = [
  {
    domain: 'Cloud Architecture',
    question: 'Which cloud database architecture should we adopt?',
    criteria: [
      { name: 'Monthly Cost', weight: 30, direction: 'LOWER_IS_BETTER' },
      { name: 'Availability SLA', weight: 30, direction: 'HIGHER_IS_BETTER' },
      { name: 'Operational Overhead', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Query Throughput', weight: 20, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['Managed Cloud SQL', 'Self-Hosted Cluster', 'Serverless Distributed DB']
  },
  {
    domain: 'Supply Chain',
    question: 'Which packaging supplier should we contract for Q3-Q4?',
    criteria: [
      { name: 'Unit Cost', weight: 30, direction: 'LOWER_IS_BETTER' },
      { name: 'Material Quality', weight: 25, direction: 'HIGHER_IS_BETTER' },
      { name: 'Lead Time Days', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Fulfillment Reliability', weight: 15, direction: 'HIGHER_IS_BETTER' },
      { name: 'Disruption Risk', weight: 10, direction: 'LOWER_IS_BETTER' }
    ],
    altNames: ['EcoPack Domestic', 'GlobalFlex Bio', 'RapidBox Regional']
  },
  {
    domain: 'Cybersecurity',
    question: 'Which zero-trust IAM platform should we deploy?',
    criteria: [
      { name: 'Threat Detection Rate', weight: 35, direction: 'HIGHER_IS_BETTER' },
      { name: 'Annual License Cost', weight: 25, direction: 'LOWER_IS_BETTER' },
      { name: 'Deployment Latency', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Compliance Coverage', weight: 20, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['SentinelZero', 'OktaGuard Enterprise', 'CloudIAM Core']
  },
  {
    domain: 'Engineering Hiring',
    question: 'Which principal architect candidate fits our platform team?',
    criteria: [
      { name: 'System Design Depth', weight: 35, direction: 'HIGHER_IS_BETTER' },
      { name: 'Leadership & Mentorship', weight: 25, direction: 'HIGHER_IS_BETTER' },
      { name: 'Compensation Ask', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Onboarding Ramp Weeks', weight: 20, direction: 'LOWER_IS_BETTER' }
    ],
    altNames: ['Candidate Alpha', 'Candidate Beta', 'Candidate Gamma']
  },
  {
    domain: 'Finance & M&A',
    question: 'Which acquisition target offers the best strategic ROI?',
    criteria: [
      { name: 'Projected 3Y IRR', weight: 35, direction: 'HIGHER_IS_BETTER' },
      { name: 'Integration Risk', weight: 25, direction: 'LOWER_IS_BETTER' },
      { name: 'Acquisition Multiple', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Customer Retention', weight: 20, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['Target Nova', 'Target Meridian', 'Target Apex']
  },
  {
    domain: 'Healthcare Tech',
    question: 'Which clinical triage AI vendor should the hospital pilot?',
    criteria: [
      { name: 'Diagnostic Sensitivity', weight: 40, direction: 'HIGHER_IS_BETTER' },
      { name: 'False Positive Rate', weight: 25, direction: 'LOWER_IS_BETTER' },
      { name: 'HIPAA Audit Readiness', weight: 20, direction: 'HIGHER_IS_BETTER' },
      { name: 'Per-Bed Cost', weight: 15, direction: 'LOWER_IS_BETTER' }
    ],
    altNames: ['MedAssist AI', 'ClinCore Triage', 'VitalSense Pro']
  },
  {
    domain: 'Product Strategy',
    question: 'Which Q1 product initiative should receive primary engineering allocation?',
    criteria: [
      { name: 'ARR Impact', weight: 35, direction: 'HIGHER_IS_BETTER' },
      { name: 'Engineering Effort', weight: 25, direction: 'LOWER_IS_BETTER' },
      { name: 'Churn Reduction', weight: 25, direction: 'HIGHER_IS_BETTER' },
      { name: 'Execution Risk', weight: 15, direction: 'LOWER_IS_BETTER' }
    ],
    altNames: ['Enterprise SSO & Audit', 'Self-Serve AI Copilot', 'Mobile Offline Sync']
  },
  {
    domain: 'Sustainability',
    question: 'Which renewable energy PPA structure should our data centers sign?',
    criteria: [
      { name: 'LCOE ($/MWh)', weight: 30, direction: 'LOWER_IS_BETTER' },
      { name: 'Carbon Offset %', weight: 30, direction: 'HIGHER_IS_BETTER' },
      { name: 'Grid Curtailment Risk', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Contract Flexibility', weight: 20, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['Solar + Storage PPA', 'Offshore Wind PPA', 'Hydro Baseload Contract']
  },
  {
    domain: 'E-Commerce Logistics',
    question: 'Which last-mile fulfillment carrier should we partner with?',
    criteria: [
      { name: 'Cost Per Parcel', weight: 35, direction: 'LOWER_IS_BETTER' },
      { name: 'On-Time Delivery %', weight: 30, direction: 'HIGHER_IS_BETTER' },
      { name: 'Damage Claim Rate', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'API Tracking Quality', weight: 15, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['SwiftRoute Express', 'MetroDrop Logistics', 'NationalParcel Co']
  },
  {
    domain: 'Marketing Attribution',
    question: 'Which customer acquisition channel should receive Q2 budget?',
    criteria: [
      { name: 'LTV to CAC Ratio', weight: 40, direction: 'HIGHER_IS_BETTER' },
      { name: 'Payback Period Months', weight: 25, direction: 'LOWER_IS_BETTER' },
      { name: 'Conversion Rate %', weight: 20, direction: 'HIGHER_IS_BETTER' },
      { name: 'Channel Saturation Risk', weight: 15, direction: 'LOWER_IS_BETTER' }
    ],
    altNames: ['Partner Co-Marketing', 'Technical SEO & Docs', 'Paid Search Enterprise']
  },
  {
    domain: 'Real Estate Investment',
    question: 'Which commercial property offers the strongest risk-adjusted yield?',
    criteria: [
      { name: 'Net Cap Rate %', weight: 35, direction: 'HIGHER_IS_BETTER' },
      { name: 'Vacancy Risk %', weight: 25, direction: 'LOWER_IS_BETTER' },
      { name: 'CapEx Renovation Cost', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'Tenant Credit Rating', weight: 20, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['Midtown Mixed-Use', 'Logistics Hub West', 'Suburban Medical Plaza']
  },
  {
    domain: 'Enterprise SaaS',
    question: 'Which observability & APM platform should we standardize on?',
    criteria: [
      { name: 'Annual TCO', weight: 30, direction: 'LOWER_IS_BETTER' },
      { name: 'Trace Ingestion Speed', weight: 25, direction: 'HIGHER_IS_BETTER' },
      { name: 'Alert Noise Ratio', weight: 20, direction: 'LOWER_IS_BETTER' },
      { name: 'OpenTelemetry Native', weight: 25, direction: 'HIGHER_IS_BETTER' }
    ],
    altNames: ['Datadog Enterprise', 'Grafana Cloud Stack', 'Honeycomb Telemetry']
  }
];

/**
 * Deterministic pseudo-random number generator (Mulberry32) for reproducible datasets.
 */
function createRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a curated dataset of labeled decision-alternative examples.
 *
 * @param {number} numScenarios - Number of multi-alternative decision scenarios to generate
 * @param {number} seed - Random seed for reproducibility
 * @param {number} startIndex - Starting scenario index (for chunked/streaming generation)
 * @returns {Array<Object>} Labeled training records
 */
export function generateTrainingDataset(numScenarios = 1000, seed = 2026, startIndex = 0) {
  const rng = createRng(seed + startIndex * 7919);
  const records = [];

  for (let offset = 0; offset < numScenarios; offset++) {
    const s = startIndex + offset;
    const template = DOMAIN_TEMPLATES[s % DOMAIN_TEMPLATES.length];
    const criteria = template.criteria.map((c, idx) => ({
      id: `c-${s}-${idx}`,
      ...c
    }));

    // Create 3 distinct archetypes per scenario:
    // 0: Balanced strong candidate, 1: High-variance risky specialist, 2: Weaker/costly option (shuffled)
    const archetypes = [0, 1, 2].sort(() => rng() - 0.5);
    const alternatives = template.altNames.map((name, idx) => {
      const arch = archetypes[idx];
      const scores = {};
      criteria.forEach((c) => {
        const isLower = c.direction === 'LOWER_IS_BETTER';
        let base;
        if (arch === 0) {
          // Balanced strong performer
          base = isLower ? 20 + rng() * 30 : 65 + rng() * 28;
        } else if (arch === 1) {
          // Polarized specialist (high variance)
          const extreme = rng() > 0.5;
          base = extreme
            ? (isLower ? 10 + rng() * 15 : 80 + rng() * 18)
            : (isLower ? 65 + rng() * 30 : 20 + rng() * 25);
        } else {
          // Mediocre / weak option
          base = isLower ? 55 + rng() * 35 : 25 + rng() * 35;
        }
        scores[c.id] = Math.round(base * 100) / 100;
      });
      return {
        id: `a-${s}-${idx}`,
        name,
        scores
      };
    });

    // Generate realistic supporting & conflicting evidence
    const evidence = [];
    alternatives.forEach((alt, idx) => {
      const arch = archetypes[idx];
      const evCount = 1 + Math.floor(rng() * 4);
      for (let e = 0; e < evCount; e++) {
        const conflictProb = arch === 0 ? 0.18 : arch === 1 ? 0.45 : 0.65;
        const direction = rng() < conflictProb ? 'CONFLICTING' : 'SUPPORTING';
        evidence.push({
          title: `${template.domain} Benchmark #${e + 1}`,
          source: 'Historical Audit',
          source_type: 'Report',
          evidence_text: `Empirical observation for ${alt.name}`,
          supporting_alternative: alt.name,
          evidence_direction: direction
        });
      }
    });

    const engineResult = executeDecisionEngine({
      criteria,
      alternatives,
      evidence
    });

    // Determine ground-truth outcome quality & optimal choice with realistic domain dynamics
    const scoredRankings = engineResult.rankings.map((r) => {
      const features = extractAlternativeFeatures({
        ranking: r,
        allRankings: engineResult.rankings,
        evidence
      });
      // Unpack key signals
      const [
        overallScore,
        scoreMargin,
        volatility,
        minCrit,
        ,
        suppRatio,
        confRatio,
        evCov,
        ,
        riskScore
      ] = features;

      // Ground-truth latent outcome quality (combines deterministic score, evidence backing, and risk penalty)
      const noise = (rng() - 0.5) * 4;
      const latentQuality = Math.max(
        0,
        Math.min(
          100,
          0.62 * overallScore +
            0.18 * suppRatio -
            0.14 * confRatio -
            0.12 * riskScore +
            0.08 * minCrit +
            0.06 * evCov -
            0.05 * volatility +
            0.05 * scoreMargin +
            noise
        )
      );

      return {
        domain: template.domain,
        scenarioId: `scenario-${s}`,
        alternativeName: r.alternative.name,
        features,
        latentQuality: Math.round(latentQuality * 100) / 100,
        isEngineWinner: r.rank === 1
      };
    });

    // Highest latent outcome quality in each scenario is the optimal choice (label = 1)
    const maxQuality = Math.max(...scoredRankings.map((item) => item.latentQuality));
    scoredRankings.forEach((item) => {
      records.push({
        ...item,
        isOptimalChoice: item.latentQuality === maxQuality ? 1 : 0
      });
    });
  }

  return records;
}
