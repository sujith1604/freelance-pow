const Work = require('../models/Work');

async function calculateReputation(userId) {
  const works = await Work.countDocuments({ userId });

  const reputationScore = works * 10;

  return reputationScore;
}

module.exports = calculateReputation;