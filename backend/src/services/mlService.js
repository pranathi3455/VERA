/**
 * VERA ML Inference & Online Learning Service
 *
 * Loads the pre-trained model artifact (trainedModel.json), performs real-time
 * inference on analyzed decisions, and supports incremental retraining with
 * new labeled decision examples.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { executeDecisionEngine } from './decisionEngine.js';
import { extractAlternativeFeatures, transformWithScaler } from '../ml/featureExtractor.js';
import {
  predictLogistic,
  predictMLP,
  predictRidge,
  runTrainingPipeline
} from '../ml/mlTrainer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODEL_PATH = path.join(__dirname, '..', 'ml', 'trainedModel.json');
const FEEDBACK_PATH = path.join(__dirname, '..', '..', 'data', 'ml_feedback.json');

let cachedModel = null;

function loadModel() {
  if (cachedModel) return cachedModel;
  if (fs.existsSync(MODEL_PATH)) {
    const raw = fs.readFileSync(MODEL_PATH, 'utf8');
    cachedModel = JSON.parse(raw);
    return cachedModel;
  }
  cachedModel = runTrainingPipeline({ numScenarios: 33334 });
  fs.writeFileSync(MODEL_PATH, JSON.stringify(cachedModel, null, 2), 'utf8');
  return cachedModel;
}

function loadCustomExamples() {
  try {
    if (fs.existsSync(FEEDBACK_PATH)) {
      return JSON.parse(fs.readFileSync(FEEDBACK_PATH, 'utf8'));
    }
  } catch {
    // Ignore malformed feedback store
  }
  return [];
}

function saveCustomExamples(records) {
  const dir = path.dirname(FEEDBACK_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(FEEDBACK_PATH, JSON.stringify(records, null, 2), 'utf8');
}

/**
 * Predicts optimal-choice probabilities and outcome quality for a decision analysis.
 */
export function predictDecisionInsights({ engineResult, evidence = [] }) {
  const model = loadModel();
  const rankings = engineResult?.rankings || [];
  if (rankings.length === 0) return null;

  const classifier = model.selectedClassifier;
  const regressor = model.outcomeRegressor;

  const rawPredictions = rankings.map((r) => {
    const rawVec = extractAlternativeFeatures({
      ranking: r,
      allRankings: rankings,
      evidence
    });
    const scaledVec = transformWithScaler(rawVec, model.scaler);

    const prob =
      classifier.type === 'mlp_neural_net'
        ? predictMLP(classifier, scaledVec)
        : predictLogistic(classifier, scaledVec);
    const quality = predictRidge(regressor, scaledVec);

    return {
      alternativeName: r.alternative?.name || 'Alternative',
      rawProb: prob,
      predictedOutcomeQuality: Math.round(quality * 10) / 10
    };
  });

  // Normalize probabilities across alternatives so they sum to 100%
  const probSum = rawPredictions.reduce((s, p) => s + p.rawProb, 0) || 1;
  const maxProb = Math.max(...rawPredictions.map((p) => p.rawProb));

  const predictions = rawPredictions.map((p) => ({
    alternativeName: p.alternativeName,
    winProbabilityPct: Math.round((p.rawProb / probSum) * 1000) / 10,
    optimalConfidencePct: Math.round(p.rawProb * 1000) / 10,
    predictedOutcomeQuality: p.predictedOutcomeQuality,
    isMlRecommended: p.rawProb === maxProb
  }));

  return {
    modelType: classifier.type,
    modelVersion: model.version,
    trainedAt: model.trainedAt,
    trainedSamples: model.datasetStats?.totalSamples || 0,
    testAccuracyPct: Math.round((model.evaluation?.test?.classification?.accuracy || 0) * 1000) / 10,
    testF1Score: model.evaluation?.test?.classification?.f1Score || 0,
    predictions,
    topFeatureDrivers: (model.featureImportances || []).slice(0, 5)
  };
}

/**
 * Returns full ML model status, evaluation metrics, and feature importances.
 */
export function getMlModelStatus() {
  const model = loadModel();
  return {
    version: model.version,
    trainedAt: model.trainedAt,
    selectedClassifier: model.selectedClassifier?.type,
    datasetStats: model.datasetStats,
    featureImportances: model.featureImportances,
    evaluation: model.evaluation
  };
}

/**
 * Trains or fine-tunes the ML model with new labeled decision examples.
 * Each example provides { domain, criteria, alternatives, evidence, optimalAlternativeName }.
 */
export function trainWithNewExamples(examples = []) {
  const existing = loadCustomExamples();
  const newRecords = [];

  examples.forEach((ex, idx) => {
    if (!ex?.criteria || !ex?.alternatives || ex.alternatives.length < 2) return;
    const engineResult = executeDecisionEngine({
      criteria: ex.criteria,
      alternatives: ex.alternatives,
      evidence: ex.evidence || []
    });

    const scenarioId = `custom-${Date.now()}-${idx}`;
    const targetName = (
      ex.optimalAlternativeName ||
      engineResult.recommendedAlternative?.alternative?.name ||
      ''
    ).toLowerCase();

    engineResult.rankings.forEach((r) => {
      const features = extractAlternativeFeatures({
        ranking: r,
        allRankings: engineResult.rankings,
        evidence: ex.evidence || []
      });
      const isOptimal = (r.alternative?.name || '').toLowerCase() === targetName ? 1 : 0;
      const latentQuality = isOptimal
        ? Math.min(100, Math.max(r.overallScore, 75))
        : Math.max(0, Math.min(r.overallScore, 65));

      newRecords.push({
        domain: ex.domain || 'Custom',
        scenarioId,
        alternativeName: r.alternative?.name,
        features,
        latentQuality,
        isEngineWinner: r.rank === 1,
        isOptimalChoice: isOptimal
      });
    });
  });

  const combinedCustom = [...existing, ...newRecords];
  if (newRecords.length > 0) {
    saveCustomExamples(combinedCustom);
  }

  const updatedArtifact = runTrainingPipeline({
    numScenarios: 33334,
    extraRecords: combinedCustom
  });

  fs.writeFileSync(MODEL_PATH, JSON.stringify(updatedArtifact, null, 2), 'utf8');
  cachedModel = updatedArtifact;

  return {
    addedRecords: newRecords.length,
    totalCustomRecords: combinedCustom.length,
    status: getMlModelStatus()
  };
}
