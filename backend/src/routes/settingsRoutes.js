import { Router } from 'express';
import * as settingsController from '../controllers/settingsController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

// Apply optional authentication to all settings routes
router.use(optionalAuth);

router.get('/', settingsController.handleGetSettings);
router.put('/', settingsController.handleUpdateSettings);
router.patch('/', settingsController.handleUpdateSettings);
router.post('/reset', settingsController.handleResetSettings);

export default router;
