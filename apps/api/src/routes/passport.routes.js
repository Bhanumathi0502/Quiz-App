const express = require('express');
const passportController = require('../controllers/passport.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/me', requireAuth, passportController.getMyPassport);
router.get('/verify/:hash', passportController.verifyPassportHash);

module.exports = router;
