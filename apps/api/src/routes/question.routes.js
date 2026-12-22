const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const questionController = require('../controllers/question.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const questionSchema = z.object({
  type: z.enum(['mcq', 'true_false', 'short_text', 'coding', 'scenario']).default('mcq'),
  prompt: z.string().trim().min(5).max(2000),
  options: z.array(z.string()).default([]),
  correctAnswer: z.string().trim().min(1),
  explanation: z.string().optional(),
  rubricKeywords: z.array(z.string()).optional(),
  difficulty: z.number().min(1).max(5).default(3),
  conceptId: z.string().min(1),
  tags: z.array(z.string()).optional(),
  translations: z.record(z.object({ prompt: z.string(), options: z.array(z.string()).optional() })).optional(),
  codeLanguage: z.enum(['javascript', 'python', '']).optional(),
  codeTemplate: z.string().optional(),
  testCases: z
    .array(
      z.object({
        input: z.string().default(''),
        expectedOutput: z.string(),
        isHidden: z.boolean().default(false),
      })
    )
    .optional(),
});

const dnaCheckSchema = z.object({
  prompt: z.string().trim().min(3),
  conceptId: z.string().optional(),
});

const bulkSchema = z.object({
  questions: z.array(questionSchema).min(1).max(100),
});

router.use(requireAuth, authorize(ROLES.TEACHER, ROLES.ADMIN));

router.post('/check-dna', validate(dnaCheckSchema), questionController.checkQuestionDna);
router.post('/bulk', validate(bulkSchema), questionController.bulkImportQuestions);
router.get('/', questionController.listQuestions);
router.post('/', validate(questionSchema), questionController.createQuestion);
router.put('/:id', questionController.updateQuestion);
router.delete('/:id', questionController.deleteQuestion);

module.exports = router;
