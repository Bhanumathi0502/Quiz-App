const express = require('express');
const { z } = require('zod');
const { ROLES } = require('@quizmaster/shared');
const conceptController = require('../controllers/concept.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

const createConceptSchema = z.object({
  name: z.string().trim().min(2).max(100),
  subject: z.string().trim().min(2).max(80),
  description: z.string().max(500).optional(),
  prerequisites: z.array(z.string()).optional(),
  difficultyWeight: z.number().min(1).max(5).optional(),
});

router.get('/', requireAuth, conceptController.listConcepts);
router.post(
  '/',
  requireAuth,
  authorize(ROLES.TEACHER, ROLES.ADMIN),
  validate(createConceptSchema),
  conceptController.createConcept
);

module.exports = router;
