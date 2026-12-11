/**
 * CLI script to train VERA's ML models on multi-domain decision examples
 * and save the trained artifact to backend/src/ml/trainedModel.json.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runStreamingTrainingPipeline } from './mlTrainer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'trainedModel.json');

console.log('====================================================');
console.log('   VERA MACHINE LEARNING TRAINING PIPELINE');
console.log('====================================================\n');

const artifact = runStreamingTrainingPipeline({ totalScenarios: 3333334 });

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(artifact, null, 2), 'utf8');

console.log(`Dataset: ${artifact.datasetStats.totalSamples} samples across ${artifact.datasetStats.domainsCovered.length} domains`);
console.log(`Splits:  Train=${artifact.datasetStats.trainSamples} | Val=${artifact.datasetStats.valSamples} | Test=${artifact.datasetStats.testSamples}\n`);

console.log('Validation Model Comparison:');
console.log('  Naive Baseline     :', JSON.stringify(artifact.evaluation.validation.naiveBaseline));
console.log('  Logistic Regression:', JSON.stringify(artifact.evaluation.validation.logisticRegression));
console.log('  2-Layer MLP Net    :', JSON.stringify(artifact.evaluation.validation.mlpNeuralNet));
console.log('  Ridge Regressor    :', JSON.stringify(artifact.evaluation.validation.ridgeRegressor));

console.log('\nSelected Classifier  :', artifact.selectedClassifier.type);
console.log('Held-Out Test Metrics:', JSON.stringify(artifact.evaluation.test));

console.log('\nTop Learned Feature Importances:');
artifact.featureImportances.slice(0, 5).forEach((f, i) => {
  console.log(`  ${i + 1}. ${f.feature} (${f.importancePct}%, weight=${f.weight})`);
});

console.log(`\nSaved trained model artifact to: ${OUTPUT_PATH}`);
