import * as mlService from '../services/mlService.js';
import { executeDecisionEngine } from '../services/decisionEngine.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

export const handleGetMlStatus = async (req, res, next) => {
  try {
    const status = mlService.getMlModelStatus();
    sendSuccess(res, status, 200);
  } catch (error) {
    next(error);
  }
};

export const handlePredictMl = async (req, res, next) => {
  try {
    const { criteria, alternatives, evidence = [] } = req.body || {};
    if (!Array.isArray(criteria) || !Array.isArray(alternatives) || alternatives.length < 2) {
      throw new AppError(
        'Prediction requires valid criteria and at least 2 alternatives.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const engineResult = executeDecisionEngine({ criteria, alternatives, evidence });
    const mlInsights = mlService.predictDecisionInsights({ engineResult, evidence });

    sendSuccess(res, { engineResult, mlInsights }, 200);
  } catch (error) {
    next(error);
  }
};

export const handleTrainMl = async (req, res, next) => {
  try {
    const { examples = [] } = req.body || {};
    if (!Array.isArray(examples)) {
      throw new AppError('examples must be an array of decision scenarios.', 400, 'VALIDATION_ERROR');
    }

    const result = mlService.trainWithNewExamples(examples);
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};
