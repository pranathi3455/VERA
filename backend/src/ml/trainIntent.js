/**
 * CLI script to train VERA's NLP Intent Classifier on 10,000,000 examples
 * (casual messages, factual questions, and decision queries).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { predictIntent, trainIntentModelStreaming } from './intentClassifier.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'intentModel.json');

console.log('====================================================');
console.log('   VERA NLP INTENT CLASSIFIER (10,000,000 EXAMPLES)');
console.log('====================================================\n');

const t0 = Date.now();
const model = trainIntentModelStreaming({ totalExamples: 10000000 });
const elapsedSec = ((Date.now() - t0) / 1000).toFixed(2);

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(model), 'utf8');

console.log(`Trained in ${elapsedSec}s`);
console.log(`Dataset: ${model.datasetStats.totalExamples} examples (Train=${model.datasetStats.trainExamples}, Val=${model.datasetStats.valExamples}, Test=${model.datasetStats.testExamples})`);
console.log(`Validation Accuracy: ${(model.evaluation.validation.accuracy * 100).toFixed(2)}%`);
console.log(`Held-Out Test Accuracy: ${(model.evaluation.test.accuracy * 100).toFixed(2)}%`);

const probes = [
  'i am vasista',
  'hey vera',
  'wt are you doing',
  'will you marry me',
  'what is machine learning',
  'should i choose React or Vue',
  'iphone vs samsung which is better'
];
console.log('\nSample Predictions:');
probes.forEach((p) => {
  const res = predictIntent(model, p);
  console.log(`  "${p}" -> ${res.intent} (${(res.confidence * 100).toFixed(1)}%)`);
});
console.log(`\nSaved intent model to: ${OUTPUT_PATH}`);
