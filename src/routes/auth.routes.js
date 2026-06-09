const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const authController = require('../controllers/auth.controller');
const { auth } = require('../middlewares/auth.middleware');
const validateApp = require('../middlewares/validateApp.middleware');

router.post('/request-otp', validateApp, asyncHandler(authController.requestOtp));
router.post('/verify-otp', validateApp, asyncHandler(authController.verifyOtp));
router.post('/refresh-token', asyncHandler(authController.refreshToken));
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', auth, validateApp, asyncHandler(authController.me));
router.patch('/me', auth, validateApp, asyncHandler(authController.updateProfile));
router.get('/sessions', auth, validateApp, asyncHandler(authController.sessions));
router.delete('/sessions/:deviceId', auth, validateApp, asyncHandler(authController.logoutSession));
router.delete('/sessions', auth, validateApp, asyncHandler(authController.logoutAll));

module.exports = router;
