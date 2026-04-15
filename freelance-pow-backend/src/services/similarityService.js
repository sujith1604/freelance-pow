const axios = require("axios");

const getFallbackSimilarity = (text1 = "", text2 = "") => {
  const normalize = (text) =>
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);

  const words1 = normalize(text1);
  const words2 = normalize(text2);

  if (!words1.length || !words2.length) return 0;

  const common = words1.filter((word) => words2.includes(word));
  return common.length / Math.max(words1.length, words2.length);
};

const compareTexts = async (text1, text2) => {
  try {
    const response = await axios.post("http://localhost:5001/compare", {
      text1,
      text2,
    });

    return {
      score: Number(response.data?.similarity) || 0,
      provider: "embedding-service",
    };
  } catch (error) {
    return {
      score: getFallbackSimilarity(text1, text2),
      provider: "fallback-keyword",
    };
  }
};

const findBestWorkMatch = async (content, works = []) => {
  let bestScore = 0;
  let matchedWork = null;
  let provider = "fallback-keyword";

  for (const work of works) {
    const result = await compareTexts(content, work.content);
    if (result.score > bestScore) {
      bestScore = result.score;
      matchedWork = work;
      provider = result.provider;
    }
  }

  return {
    similarityScore: bestScore,
    matchedWorkId: matchedWork?._id || null,
    similarityProvider: provider,
  };
};

module.exports = {
  compareTexts,
  findBestWorkMatch,
};
