const BADGE_DEFINITIONS = Object.freeze([
  {
    id: 'first_quiz',
    title: 'First Steps',
    description: 'Completed your first quiz assessment.',
    criteria: 'quizzes >= 1',
  },
  {
    id: 'mastery_streak',
    title: 'Mastery Streak',
    description: 'Achieved 85%+ accuracy across 5 or more quizzes.',
    criteria: 'quizzes >= 5 && avgAccuracy >= 85',
  },
  {
    id: 'concept_builder',
    title: 'Reverse Thinker',
    description: 'Had a Reverse Quiz question approved by a teacher.',
    criteria: 'approvedReverseQuestions >= 1',
  },
  {
    id: 'memory_keeper',
    title: 'Memory Keeper',
    description: 'Completed a 30-day retention review.',
    criteria: 'completed30DayReview >= 1',
  },
  {
    id: 'live_champion',
    title: 'Live Arena Champion',
    description: 'Finished 1st in a Live Quiz Battle.',
    criteria: 'liveWins >= 1',
  },
]);

module.exports = { BADGE_DEFINITIONS };
