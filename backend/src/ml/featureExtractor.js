/**
 * VERA ML Feature Extractor
 *
 * Extracts standardized numerical feature vectors from multi-criteria
 * decision alternatives, criterion scores, risk metrics, and evidence signals.
 */

export const FEATURE_NAMES = [
  'overallScore',
  'scoreMargin',
  'volatility',
  'minCriterionScore',
  'maxCriterionScore',
  'supportingEvidenceRatio',
  'conflictingEvidenceRatio',
  'evidenceCoverage',
  'weightedTopShare',
  'riskScore'
];

/**
 * Extracts a fixed-length numerical feature vector for one alternative
 * within a decision analysis context.
 *
 * @param {Object} params
 * @param {Object} params.ranking - Ranked alternative entry from decisionEngine
 * @param {Array}  params.allRankings - All ranked alternatives for margin calculation
 * @param {Array}  params.evidence - Evidence items attached to the decision
 * @returns {number[]} Feature vector aligned with FEATURE_NAMES
 */
export function extractAlternativeFeatures({ ranking, allRankings = [], evidence = [] }) {
  const overallScore = Number(ranking?.overallScore ?? 0);

  // Margin relative to the best other alternative
  const otherScores = allRankings
    .filter((r) => r?.alternative?.name !== ranking?.alternative?.name)
    .map((r) => Number(r?.overallScore ?? 0));
  const bestOther = otherScores.length > 0 ? Math.max(...otherScores) : overallScore;
  const scoreMargin = overallScore - bestOther;

  const criterionScores = ranking?.criterionScores || [];
  const normScores = criterionScores.map((cs) => Number(cs?.normalizedScore ?? 0));

  let volatility = 0;
  let minCriterionScore = 0;
  let maxCriterionScore = 0;
  if (normScores.length > 0) {
    const mean = normScores.reduce((s, v) => s + v, 0) / normScores.length;
    const variance = normScores.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / normScores.length;
    volatility = Math.sqrt(variance);
    minCriterionScore = Math.min(...normScores);
    maxCriterionScore = Math.max(...normScores);
  }

  // Weighted share of the single highest-contributing criterion
  const weightedScores = criterionScores.map((cs) => Number(cs?.weightedScore ?? 0));
  const totalWeighted = weightedScores.reduce((s, v) => s + v, 0);
  const maxWeighted = weightedScores.length > 0 ? Math.max(...weightedScores) : 0;
  const weightedTopShare = totalWeighted > 0 ? (maxWeighted / totalWeighted) * 100 : 0;

  // Evidence signals for this alternative
  const altName = (ranking?.alternative?.name || '').toLowerCase();
  const altEvidence = (evidence || []).filter(
    (ev) => (ev.supporting_alternative || ev.supportingAlternative || '').toLowerCase() === altName
  );
  const totalAltEv = altEvidence.length;
  const supportingCount = altEvidence.filter(
    (ev) => (ev.evidence_direction || ev.evidenceDirection || '').toUpperCase() === 'SUPPORTING'
  ).length;
  const conflictingCount = altEvidence.filter(
    (ev) => (ev.evidence_direction || ev.evidenceDirection || '').toUpperCase() === 'CONFLICTING'
  ).length;

  const supportingEvidenceRatio = totalAltEv > 0 ? (supportingCount / totalAltEv) * 100 : 50;
  const conflictingEvidenceRatio = totalAltEv > 0 ? (conflictingCount / totalAltEv) * 100 : 0;
  const evidenceCoverage = Math.min(100, (totalAltEv / 4) * 100);

  const riskScore = Number(ranking?.riskAssessment?.riskScore ?? ranking?.riskScore ?? 50);

  return [
    round4(overallScore),
    round4(scoreMargin),
    round4(volatility),
    round4(minCriterionScore),
    round4(maxCriterionScore),
    round4(supportingEvidenceRatio),
    round4(conflictingEvidenceRatio),
    round4(evidenceCoverage),
    round4(weightedTopShare),
    round4(riskScore)
  ];
}

function round4(val) {
  return Math.round((Number.isFinite(val) ? val : 0) * 10000) / 10000;
}

/**
 * Fits a StandardScaler (mean & std) strictly on training feature matrix.
 * Zero-variance features default to std = 1 to avoid division by zero.
 */
export function fitStandardScaler(X) {
  if (!X || X.length === 0) {
    return {
      means: new Array(FEATURE_NAMES.length).fill(0),
      stds: new Array(FEATURE_NAMES.length).fill(1)
    };
  }
  const numFeatures = X[0].length;
  const means = new Array(numFeatures).fill(0);
  const stds = new Array(numFeatures).fill(0);

  for (let i = 0; i < X.length; i++) {
    for (let j = 0; j < numFeatures; j++) {
      means[j] += X[i][j];
    }
  }
  for (let j = 0; j < numFeatures; j++) {
    means[j] /= X.length;
  }

  for (let i = 0; i < X.length; i++) {
    for (let j = 0; j < numFeatures; j++) {
      stds[j] += Math.pow(X[i][j] - means[j], 2);
    }
  }
  for (let j = 0; j < numFeatures; j++) {
    const s = Math.sqrt(stds[j] / X.length);
    stds[j] = s > 1e-8 ? s : 1;
  }

  return { means, stds };
}

/**
 * Applies a pre-fitted StandardScaler to a feature matrix or single vector.
 */
export function transformWithScaler(X, scaler) {
  const { means, stds } = scaler;
  if (Array.isArray(X[0])) {
    return X.map((row) => row.map((val, j) => (val - means[j]) / stds[j]));
  }
  return X.map((val, j) => (val - means[j]) / stds[j]);
}
