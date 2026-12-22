const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const teacherController = require('../controllers/teacher.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const gradeSchema = z.object({
  questionId: z.string().min(1),
  isCorrect: z.boolean().optional(),
  teacherScore: z.number().min(0).max(10).optional(),
  teacherFeedback: z.string().max(1000).optional(),
});

router.use(requireAuth, authorize(ROLES.TEACHER, ROLES.ADMIN));

router.get('/grading-queue', teacherController.getGradingQueue);
router.patch('/attempts/:id/grade', validate(gradeSchema), teacherController.gradeAttemptAnswer);

module.exports = router;
