import * as settingsService from '../services/settingsService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const handleGetSettings = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const settings = await settingsService.getUserSettings(userId);
    sendSuccess(res, settings, 200);
  } catch (err) {
    next(err);
  }
};

export const handleUpdateSettings = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const updated = await settingsService.updateUserSettings(userId, req.body);
    sendSuccess(res, updated, 200);
  } catch (err) {
    next(err);
  }
};

export const handleResetSettings = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    const reset = await settingsService.resetUserSettings(userId);
    sendSuccess(res, reset, 200);
  } catch (err) {
    next(err);
  }
};
