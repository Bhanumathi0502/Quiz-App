const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const liveController = require('../controllers/live.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const createLiveSchema = z.object({
  quizId: z.string().min(1),
});

router.use(requireAuth);

router.post(
  '/sessions',
  authorize(ROLES.TEACHER, ROLES.ADMIN),
  validate(createLiveSchema),
  liveController.createLiveSession
);
router.get('/sessions/:code', liveController.getLiveSessionByCode);

module.exports = router;
