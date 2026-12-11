/**
 * VERA Machine Learning Pipeline & Online Learning Verification Test
 */

import assert from 'node:assert/strict';
import { executeDecisionEngine } from './src/services/decisionEngine.js';
import {
  getMlModelStatus,
  predictDecisionInsights,
  trainWithNewExamples
} from './src/services/mlService.js';

console.log('====================================================');
console.log('   VERA ML PIPELINE & ONLINE LEARNING TEST');
console.log('====================================================\n');

const status = getMlModelStatus();
assert.ok(status.datasetStats.totalSamples >= 3000, 'Dataset has >= 3000 samples (1000 scenarios)');
assert.ok(status.evaluation.test.classification.accuracy >= 0.75, 'Test accuracy >= 75%');
assert.ok(status.evaluation.test.regression.r2 >= 0.85, 'Outcome regressor R2 >= 0.85');
console.log(`✓ Model Status OK (${status.selectedClassifier}, Test Accuracy=${status.evaluation.test.classification.accuracy}, R2=${status.evaluation.test.regression.r2})`);

const sampleDecision = {
  criteria: [
    { id: 'c1', name: 'Cost', weight: 40, direction: 'LOWER_IS_BETTER' },
    { id: 'c2', name: 'Reliability', weight: 60, direction: 'HIGHER_IS_BETTER' }
  ],
  alternatives: [
    { id: 'a1', name: 'Cloud Provider X', scores: { c1: 250, c2: 99.9 } },
    { id: 'a2', name: 'On-Prem Legacy', scores: { c1: 450, c2: 94.0 } }
  ],
  evidence: [
    {
      title: 'Uptime Report',
      supporting_alternative: 'Cloud Provider X',
      evidence_direction: 'SUPPORTING'
    }
  ]
};

const engineResult = executeDecisionEngine(sampleDecision);
const insights = predictDecisionInsights({ engineResult, evidence: sampleDecision.evidence });

assert.ok(insights, 'ML insights generated');
assert.equal(insights.predictions.length, 2, 'Predictions returned for all alternatives');
const probSum = insights.predictions.reduce((s, p) => s + p.winProbabilityPct, 0);
assert.ok(Math.abs(probSum - 100) < 0.5, `Win probabilities sum to ~100% (got ${probSum})`);
const topPred = insights.predictions.find((p) => p.isMlRecommended);
assert.equal(topPred.alternativeName, 'Cloud Provider X', 'ML recommends Cloud Provider X');
console.log(`✓ ML Inference OK (Winner: ${topPred.alternativeName}, WinProb=${topPred.winProbabilityPct}%, Quality=${topPred.predictedOutcomeQuality})`);

// Test online learning with a new labeled example
const retrainRes = trainWithNewExamples([
  {
    domain: 'DevOps',
    criteria: sampleDecision.criteria,
    alternatives: sampleDecision.alternatives,
    evidence: sampleDecision.evidence,
    optimalAlternativeName: 'Cloud Provider X'
  }
]);
assert.equal(retrainRes.addedRecords, 2, 'Added 2 new alternative records from example');
assert.ok(retrainRes.status.datasetStats.totalSamples >= 3002, 'Total dataset grew after learning');
console.log(`✓ Online Learning OK (Total samples now: ${retrainRes.status.datasetStats.totalSamples})`);

console.log('\n====================================================');
console.log('   ALL ML TESTS PASSED SUCCESSFULLY!');
console.log('====================================================');
