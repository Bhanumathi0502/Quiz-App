const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const analyticsController = require('../controllers/analytics.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const whatIfSchema = z.object({
  targetConceptIds: z.array(z.string()).default([]),
  simulatedAccuracy: z.number().min(0).max(100).default(85),
});

router.use(requireAuth);

router.get('/student/me', analyticsController.getStudentAnalytics);
router.post('/what-if', validate(whatIfSchema), analyticsController.runWhatIfSimulation);
router.get(
  '/teacher/overview',
  authorize(ROLES.TEACHER, ROLES.ADMIN),
  analyticsController.getTeacherAnalytics
);
router.get(
  '/admin/overview',
  authorize(ROLES.ADMIN),
  analyticsController.getAdminOverview
);

module.exports = router;
