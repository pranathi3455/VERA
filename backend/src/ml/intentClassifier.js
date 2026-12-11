/**
 * VERA Streaming NLP Intent Classifier (Feature Hashing + Softmax Logistic Regression)
 *
 * Trained on 10,000,000 diverse conversational, factual, and decision examples
 * using O(1)-memory streaming mini-batch SGD.
 */

import { INTENT_LABELS, createIntentRng, generateIntentSample } from './intentDataset.js';

export const HASH_DIM = 2048;

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Extracts sparse hashed feature indices & weights for any input text.
 * Returns arrays of [indices, values] for ultra-fast dot products & updates.
 */
export function featurizeTextSparse(rawText = '') {
  const clean = String(rawText)
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const counts = new Map();
  const addFeat = (key, val = 1) => {
    const idx = fnv1a(key) % HASH_DIM;
    counts.set(idx, (counts.get(idx) || 0) + val);
  };

  const words = clean ? clean.split(' ') : [];

  // Word unigrams & bigrams
  for (let i = 0; i < words.length; i++) {
    addFeat(`w:${words[i]}`, 1);
    if (i + 1 < words.length) {
      addFeat(`b:${words[i]}_${words[i + 1]}`, 1.2);
    }
  }

  // Character 3-grams (handles typos like "wt", "hru", "im", "vasista")
  const padded = `^${clean}$`;
  for (let i = 0; i <= padded.length - 3; i++) {
    addFeat(`c:${padded.slice(i, i + 3)}`, 0.5);
  }

  // Structural cues
  if (words.length <= 3) addFeat('s:short_msg', 1.5);
  if (words.length >= 6) addFeat('s:long_msg', 1.0);
  if (/\b(vs|versus|or|compare|between|choose|decide|pick|better|prefer|recommend|pros)\b/.test(clean)) {
    addFeat('s:decision_kw', 2.0);
  }
  if (/^(i am|i'm|im|my name|hi|hey|hello|good |thanks|thank)/.test(clean)) {
    addFeat('s:casual_prefix', 2.0);
  }
  if (/^(what is|explain|how does|define|tell me about|why is)\b/.test(clean)) {
    addFeat('s:factual_prefix', 1.8);
  }

  // L2 normalize sparse vector
  let normSq = 0;
  for (const v of counts.values()) normSq += v * v;
  const norm = Math.sqrt(normSq) || 1;

  const indices = [];
  const values = [];
  for (const [idx, v] of counts.entries()) {
    indices.push(idx);
    values.push(v / norm);
  }
  return { indices, values };
}

function softmax(logits) {
  const maxLogit = Math.max(...logits);
  const exps = logits.map((z) => Math.exp(Math.max(-50, Math.min(50, z - maxLogit))));
  const sum = exps.reduce((s, v) => s + v, 0) || 1;
  return exps.map((e) => e / sum);
}

/**
 * Predicts intent class ('casual' | 'factual' | 'decision') + probabilities.
 */
export function predictIntent(model, text) {
  const { indices, values } = featurizeTextSparse(text);
  const numClasses = model.numClasses || 3;
  const logits = new Array(numClasses);

  for (let c = 0; c < numClasses; c++) {
    const w = model.weights[c];
    let z = model.biases[c];
    for (let k = 0; k < indices.length; k++) {
      z += w[indices[k]] * values[k];
    }
    logits[c] = z;
  }

  const probs = softmax(logits);
  let bestIdx = 0;
  for (let c = 1; c < numClasses; c++) {
    if (probs[c] > probs[bestIdx]) bestIdx = c;
  }

  return {
    intent: INTENT_LABELS[bestIdx],
    confidence: Math.round(probs[bestIdx] * 1000) / 1000,
    probabilities: {
      casual: Math.round(probs[0] * 1000) / 1000,
      factual: Math.round(probs[1] * 1000) / 1000,
      decision: Math.round(probs[2] * 1000) / 1000
    }
  };
}

/**
 * Trains 3-class Softmax Logistic Regression via streaming mini-batch SGD
 * on `totalExamples` (default 10,000,000) with constant O(1) memory.
 */
export function trainIntentModelStreaming({
  totalExamples = 10000000,
  batchSize = 512,
  lr = 0.25,
  l2 = 1e-5
} = {}) {
  const numClasses = INTENT_LABELS.length;
  const weights = Array.from({ length: numClasses }, () => new Float32Array(HASH_DIM));
  const biases = new Float32Array(numClasses);

  const rng = createIntentRng(2026);

  const initStats = () => ({
    total: 0,
    correct: 0,
    confusion: Array.from({ length: numClasses }, () => new Array(numClasses).fill(0))
  });
  const valStats = initStats();
  const testStats = initStats();

  let trainCount = 0;
  let valCount = 0;
  let testCount = 0;

  // Accumulate sparse mini-batch gradients
  const batchIndices = [];
  const batchValues = [];
  const batchLabels = [];

  const applyBatch = () => {
    const bLen = batchLabels.length;
    if (bLen === 0) return;
    const step = lr / bLen;

    for (let i = 0; i < bLen; i++) {
      const idxs = batchIndices[i];
      const vals = batchValues[i];
      const yt = batchLabels[i];

      const logits = [biases[0], biases[1], biases[2]];
      for (let k = 0; k < idxs.length; k++) {
        const idx = idxs[k];
        const v = vals[k];
        logits[0] += weights[0][idx] * v;
        logits[1] += weights[1][idx] * v;
        logits[2] += weights[2][idx] * v;
      }

      const probs = softmax(logits);
      for (let c = 0; c < numClasses; c++) {
        const err = probs[c] - (c === yt ? 1 : 0);
        biases[c] -= step * err;
        const w = weights[c];
        for (let k = 0; k < idxs.length; k++) {
          const idx = idxs[k];
          w[idx] -= step * (err * vals[k] + l2 * w[idx]);
        }
      }
    }

    batchIndices.length = 0;
    batchValues.length = 0;
    batchLabels.length = 0;
  };

  const evalSample = (stats, text, label) => {
    const { indices, values } = featurizeTextSparse(text);
    const logits = [biases[0], biases[1], biases[2]];
    for (let k = 0; k < indices.length; k++) {
      const idx = indices[k];
      const v = values[k];
      logits[0] += weights[0][idx] * v;
      logits[1] += weights[1][idx] * v;
      logits[2] += weights[2][idx] * v;
    }
    let best = 0;
    if (logits[1] > logits[best]) best = 1;
    if (logits[2] > logits[best]) best = 2;

    stats.total++;
    if (best === label) stats.correct++;
    stats.confusion[label][best]++;
  };

  // Stream all 10,000,000 examples: 70% train, 15% val, 15% test
  for (let i = 0; i < totalExamples; i++) {
    const { text, label } = generateIntentSample(rng);
    const bucket = i % 20;

    if (bucket < 14) {
      const { indices, values } = featurizeTextSparse(text);
      batchIndices.push(indices);
      batchValues.push(values);
      batchLabels.push(label);
      trainCount++;
      if (batchLabels.length >= batchSize) {
        applyBatch();
      }
    } else if (bucket < 17) {
      valCount++;
      evalSample(valStats, text, label);
    } else {
      testCount++;
      evalSample(testStats, text, label);
    }
  }
  applyBatch();

  const round4 = (v) => Math.round(v * 10000) / 10000;
  const finalize = (s) => ({
    accuracy: round4(s.correct / (s.total || 1)),
    total: s.total,
    confusionMatrix: s.confusion
  });

  return {
    version: '1.0.0',
    trainedAt: new Date().toISOString(),
    hashDim: HASH_DIM,
    numClasses,
    labels: INTENT_LABELS,
    datasetStats: {
      totalExamples,
      trainExamples: trainCount,
      valExamples: valCount,
      testExamples: testCount
    },
    evaluation: {
      validation: finalize(valStats),
      test: finalize(testStats)
    },
    biases: Array.from(biases).map((v) => Math.round(v * 100000) / 100000),
    weights: weights.map((arr) => Array.from(arr, (v) => Math.round(v * 100000) / 100000))
  };
}
