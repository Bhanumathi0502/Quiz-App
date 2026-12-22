const express = require('express');
const { z } = require('zod');
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  preferredLang: z.string().trim().min(2).max(10).optional(),
  avatarUrl: z.string().trim().url().or(z.literal('')).optional(),
});

router.get('/me', requireAuth, userController.getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), userController.updateProfile);

module.exports = router;
