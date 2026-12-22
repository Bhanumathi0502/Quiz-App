const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const adminController = require('../controllers/admin.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const statusSchema = z.object({
  isActive: z.boolean(),
});

router.use(requireAuth, authorize(ROLES.ADMIN));

router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', validate(statusSchema), adminController.updateUserStatus);

module.exports = router;
