const roles = require('./constants/roles');
const difficulty = require('./constants/difficulty');
const badges = require('./constants/badges');
const validators = require('./utils/validators');
const scoring = require('./utils/scoring');

module.exports = {
  ...roles,
  ...difficulty,
  ...badges,
  ...validators,
  ...scoring,
};
