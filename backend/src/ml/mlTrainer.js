/**
 * VERA Machine Learning Trainer & Evaluator
 *
 * Implements:
 * - Scenario-grouped Train / Validation / Test split (zero group leakage)
 * - Strict train-only StandardScaler fitting
 * - Model comparison:
 *     1. Naive Baseline (majority class / mean)
 *     2. L2-Regularized Logistic Regression
 *     3. 2-Layer Neural Network (MLP with ReLU + Sigmoid)
 *     4. L2-Regularized Ridge Regression (Outcome Quality Regressor)
 * - Full evaluation: Accuracy, Precision, Recall, F1, Log-Loss, Confusion Matrix, MAE, RMSE, R2
 */

import {
  FEATURE_NAMES,
  fitStandardScaler,
  transformWithScaler
} from './featureExtractor.js';
import { generateTrainingDataset } from './trainingDataset.js';

function sigmoid(z) {
  const clamped = Math.max(-500, Math.min(500, z));
  return 1 / (1 + Math.exp(-clamped));
}

function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

/**
 * Group-aware split by scenarioId (70% train, 15% val, 15% test).
 */
export function splitByScenario(records) {
  const scenarioIds = [...new Set(records.map((r) => r.scenarioId))];
  const n = scenarioIds.length;
  const trainEnd = Math.floor(n * 0.7);
  const valEnd = Math.floor(n * 0.85);

  const trainSet = new Set(scenarioIds.slice(0, trainEnd));
  const valSet = new Set(scenarioIds.slice(trainEnd, valEnd));
  const testSet = new Set(scenarioIds.slice(valEnd));

  return {
    train: records.filter((r) => trainSet.has(r.scenarioId)),
    val: records.filter((r) => valSet.has(r.scenarioId)),
    test: records.filter((r) => testSet.has(r.scenarioId))
  };
}

/**
 * Trains L2-regularized Logistic Regression via mini-batch SGD.
 */
export function trainLogisticRegression(
  X,
  y,
  { lr = 0.08, epochs = null, batchSize = 256, l2 = 0.005 } = {}
) {
  const n = X.length;
  const d = X[0].length;
  const weights = new Array(d).fill(0);
  let bias = 0;
  const numEpochs = epochs ?? (n > 5000 ? 30 : 600);
  const effBatch = Math.min(n, batchSize);

  for (let epoch = 0; epoch < numEpochs; epoch++) {
    for (let start = 0; start < n; start += effBatch) {
      const end = Math.min(n, start + effBatch);
      const bLen = end - start;
      const gradW = new Array(d).fill(0);
      let gradB = 0;

      for (let i = start; i < end; i++) {
        const pred = sigmoid(dot(weights, X[i]) + bias);
        const err = pred - y[i];
        for (let j = 0; j < d; j++) {
          gradW[j] += err * X[i][j];
        }
        gradB += err;
      }

      for (let j = 0; j < d; j++) {
        weights[j] -= lr * (gradW[j] / bLen + l2 * weights[j]);
      }
      bias -= lr * (gradB / bLen);
    }
  }

  return { type: 'logistic_regression', weights, bias };
}

export function predictLogistic(model, XRow) {
  return sigmoid(dot(model.weights, XRow) + model.bias);
}

/**
 * Trains a 2-Layer Neural Network (MLP: d -> hiddenSize (ReLU) -> 1 (Sigmoid)) via mini-batch SGD.
 */
export function trainMLP(
  X,
  y,
  { hiddenSize = 12, lr = 0.06, epochs = null, batchSize = 256, l2 = 0.002 } = {}
) {
  const n = X.length;
  const d = X[0].length;
  const numEpochs = epochs ?? (n > 5000 ? 30 : 500);
  const effBatch = Math.min(n, batchSize);

  // Deterministic Xavier-like initialization
  const W1 = Array.from({ length: hiddenSize }, (_, h) =>
    Array.from({ length: d }, (_, j) => Math.sin((h + 1) * (j + 1) * 1.37) * Math.sqrt(2 / d) * 0.5)
  );
  const b1 = new Array(hiddenSize).fill(0);
  const W2 = Array.from({ length: hiddenSize }, (_, h) => Math.cos((h + 1) * 2.13) * 0.25);
  let b2 = 0;

  for (let epoch = 0; epoch < numEpochs; epoch++) {
    for (let start = 0; start < n; start += effBatch) {
      const end = Math.min(n, start + effBatch);
      const bLen = end - start;
      const dW1 = Array.from({ length: hiddenSize }, () => new Array(d).fill(0));
      const db1 = new Array(hiddenSize).fill(0);
      const dW2 = new Array(hiddenSize).fill(0);
      let db2 = 0;

      for (let i = start; i < end; i++) {
        const x = X[i];
        const z1 = new Array(hiddenSize);
        const a1 = new Array(hiddenSize);

        for (let h = 0; h < hiddenSize; h++) {
          z1[h] = dot(W1[h], x) + b1[h];
          a1[h] = z1[h] > 0 ? z1[h] : 0; // ReLU
        }

        const out = sigmoid(dot(W2, a1) + b2);
        const dz2 = out - y[i];

        for (let h = 0; h < hiddenSize; h++) {
          dW2[h] += dz2 * a1[h];
          const da1 = dz2 * W2[h];
          const dz1 = z1[h] > 0 ? da1 : 0;
          db1[h] += dz1;
          for (let j = 0; j < d; j++) {
            dW1[h][j] += dz1 * x[j];
          }
        }
        db2 += dz2;
      }

      for (let h = 0; h < hiddenSize; h++) {
        W2[h] -= lr * (dW2[h] / bLen + l2 * W2[h]);
        b1[h] -= lr * (db1[h] / bLen);
        for (let j = 0; j < d; j++) {
          W1[h][j] -= lr * (dW1[h][j] / bLen + l2 * W1[h][j]);
        }
      }
      b2 -= lr * (db2 / bLen);
    }
  }

  return { type: 'mlp_neural_net', hiddenSize, W1, b1, W2, b2 };
}

export function predictMLP(model, XRow) {
  const a1 = new Array(model.hiddenSize);
  for (let h = 0; h < model.hiddenSize; h++) {
    const z = dot(model.W1[h], XRow) + model.b1[h];
    a1[h] = z > 0 ? z : 0;
  }
  return sigmoid(dot(model.W2, a1) + model.b2);
}

/**
 * Trains L2-regularized Ridge Regression for continuous outcome quality (0-100) via mini-batch SGD.
 */
export function trainRidgeRegression(
  X,
  y,
  { lr = 0.05, epochs = null, batchSize = 256, l2 = 0.005 } = {}
) {
  const n = X.length;
  const d = X[0].length;
  const weights = new Array(d).fill(0);
  let bias = y.reduce((s, v) => s + v, 0) / n;
  const numEpochs = epochs ?? (n > 5000 ? 30 : 600);
  const effBatch = Math.min(n, batchSize);

  for (let epoch = 0; epoch < numEpochs; epoch++) {
    for (let start = 0; start < n; start += effBatch) {
      const end = Math.min(n, start + effBatch);
      const bLen = end - start;
      const gradW = new Array(d).fill(0);
      let gradB = 0;

      for (let i = start; i < end; i++) {
        const pred = dot(weights, X[i]) + bias;
        const err = pred - y[i];
        for (let j = 0; j < d; j++) {
          gradW[j] += err * X[i][j];
        }
        gradB += err;
      }

      for (let j = 0; j < d; j++) {
        weights[j] -= lr * ((2 * gradW[j]) / bLen + l2 * weights[j]);
      }
      bias -= lr * ((2 * gradB) / bLen);
    }
  }

  return { type: 'ridge_regression', weights, bias };
}

export function predictRidge(model, XRow) {
  const val = dot(model.weights, XRow) + model.bias;
  return Math.max(0, Math.min(100, val));
}

/**
 * Evaluates binary classification predictions with full metrics & confusion matrix.
 */
export function evaluateClassification(yTrue, yProb, threshold = 0.5) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let logLoss = 0;
  const eps = 1e-12;

  for (let i = 0; i < yTrue.length; i++) {
    const yt = yTrue[i];
    const p = Math.max(eps, Math.min(1 - eps, yProb[i]));
    logLoss += -(yt * Math.log(p) + (1 - yt) * Math.log(1 - p));
    const pred = p >= threshold ? 1 : 0;
    if (yt === 1 && pred === 1) tp++;
    else if (yt === 0 && pred === 1) fp++;
    else if (yt === 0 && pred === 0) tn++;
    else fn++;
  }

  const total = yTrue.length || 1;
  const accuracy = (tp + tn) / total;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    accuracy: round4(accuracy),
    precision: round4(precision),
    recall: round4(recall),
    f1Score: round4(f1),
    logLoss: round4(logLoss / total),
    confusionMatrix: { tp, fp, tn, fn }
  };
}

/**
 * Evaluates regression predictions (MAE, RMSE, R2).
 */
export function evaluateRegression(yTrue, yPred) {
  const n = yTrue.length || 1;
  const mean = yTrue.reduce((s, v) => s + v, 0) / n;
  let absErr = 0;
  let sqErr = 0;
  let totVar = 0;

  for (let i = 0; i < n; i++) {
    const err = yPred[i] - yTrue[i];
    absErr += Math.abs(err);
    sqErr += err * err;
    totVar += Math.pow(yTrue[i] - mean, 2);
  }

  const mae = absErr / n;
  const rmse = Math.sqrt(sqErr / n);
  const r2 = totVar > 0 ? 1 - sqErr / totVar : 0;

  return {
    mae: round4(mae),
    rmse: round4(rmse),
    r2: round4(r2)
  };
}

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

/**
 * Full end-to-end training pipeline:
 * Generates dataset (plus optional custom examples), splits by scenario,
 * scales strictly on train, compares models, selects winner, and returns artifact.
 */
export function runTrainingPipeline({ numScenarios = 33334, extraRecords = [] } = {}) {
  const baseRecords = generateTrainingDataset(numScenarios, 2026);
  const allRecords = [...baseRecords, ...extraRecords];

  const { train, val, test } = splitByScenario(allRecords);

  const XTrainRaw = train.map((r) => r.features);
  const yTrainCls = train.map((r) => r.isOptimalChoice);
  const yTrainReg = train.map((r) => r.latentQuality);

  const XValRaw = val.map((r) => r.features);
  const yValCls = val.map((r) => r.isOptimalChoice);
  const yValReg = val.map((r) => r.latentQuality);

  const XTestRaw = test.map((r) => r.features);
  const yTestCls = test.map((r) => r.isOptimalChoice);
  const yTestReg = test.map((r) => r.latentQuality);

  // Strict train-only scaler fitting
  const scaler = fitStandardScaler(XTrainRaw);
  const XTrain = transformWithScaler(XTrainRaw, scaler);
  const XVal = transformWithScaler(XValRaw, scaler);
  const XTest = transformWithScaler(XTestRaw, scaler);

  // 1. Naive Baseline
  const posRate = yTrainCls.reduce((s, v) => s + v, 0) / (yTrainCls.length || 1);
  const naiveValProbs = yValCls.map(() => posRate);
  const naiveValMetrics = evaluateClassification(yValCls, naiveValProbs);

  // 2. Logistic Regression
  const logReg = trainLogisticRegression(XTrain, yTrainCls);
  const logValProbs = XVal.map((x) => predictLogistic(logReg, x));
  const logValMetrics = evaluateClassification(yValCls, logValProbs);

  // 3. 2-Layer MLP Neural Net
  const mlp = trainMLP(XTrain, yTrainCls);
  const mlpValProbs = XVal.map((x) => predictMLP(mlp, x));
  const mlpValMetrics = evaluateClassification(yValCls, mlpValProbs);

  // Select best classifier on Validation F1 (tie-break: lower LogLoss)
  const useMlp =
    mlpValMetrics.f1Score > logValMetrics.f1Score ||
    (mlpValMetrics.f1Score === logValMetrics.f1Score &&
      mlpValMetrics.logLoss < logValMetrics.logLoss);

  const bestClassifier = useMlp ? mlp : logReg;
  const testProbs = XTest.map((x) =>
    useMlp ? predictMLP(mlp, x) : predictLogistic(logReg, x)
  );
  const testClsMetrics = evaluateClassification(yTestCls, testProbs);

  // 4. Ridge Regressor for continuous outcome quality
  const ridge = trainRidgeRegression(XTrain, yTrainReg);
  const valRegPreds = XVal.map((x) => predictRidge(ridge, x));
  const testRegPreds = XTest.map((x) => predictRidge(ridge, x));
  const valRegMetrics = evaluateRegression(yValReg, valRegPreds);
  const testRegMetrics = evaluateRegression(yTestReg, testRegPreds);

  // Normalized feature importances from Logistic Regression weights
  const absWeights = logReg.weights.map((w) => Math.abs(w));
  const weightSum = absWeights.reduce((s, v) => s + v, 0) || 1;
  const featureImportances = FEATURE_NAMES.map((name, idx) => ({
    feature: name,
    weight: round4(logReg.weights[idx]),
    importancePct: Math.round((absWeights[idx] / weightSum) * 1000) / 10
  })).sort((a, b) => b.importancePct - a.importancePct);

  return {
    version: '1.0.0',
    trainedAt: new Date().toISOString(),
    datasetStats: {
      totalSamples: allRecords.length,
      trainSamples: train.length,
      valSamples: val.length,
      testSamples: test.length,
      domainsCovered: [...new Set(allRecords.map((r) => r.domain))]
    },
    featureNames: FEATURE_NAMES,
    scaler,
    selectedClassifier: bestClassifier,
    logisticRegression: logReg,
    outcomeRegressor: ridge,
    featureImportances,
    evaluation: {
      validation: {
        naiveBaseline: naiveValMetrics,
        logisticRegression: logValMetrics,
        mlpNeuralNet: mlpValMetrics,
        ridgeRegressor: valRegMetrics
      },
      test: {
        selectedModel: bestClassifier.type,
        classification: testClsMetrics,
        regression: testRegMetrics
      }
    }
  };
}
