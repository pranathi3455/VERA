import { Router } from 'express';
import * as mlController from '../controllers/mlController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/status', mlController.handleGetMlStatus);
router.post('/predict', requireAuth, mlController.handlePredictMl);
router.post('/train', requireAuth, mlController.handleTrainMl);

export default router;
