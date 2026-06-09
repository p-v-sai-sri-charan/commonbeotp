const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const adminController = require('../controllers/admin.controller');
const { auth, requireRole } = require('../middlewares/auth.middleware');

router.post('/login', asyncHandler(adminController.login));
router.use(auth, requireRole('super_admin'));
router.post('/apps', asyncHandler(adminController.createApp));
router.get('/apps', asyncHandler(adminController.listApps));
router.patch('/apps/:appId', asyncHandler(adminController.updateApp));
router.get('/users', asyncHandler(adminController.listUsers));
router.patch('/users/:userId', asyncHandler(adminController.updateUser));
router.get('/audit-logs', asyncHandler(adminController.auditLogs));

module.exports = router;
