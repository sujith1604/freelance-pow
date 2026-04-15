const natural = require('natural');

function getSimilarity(text1, text2) {
  const tokenizer = new natural.WordTokenizer();

  const tokens1 = tokenizer.tokenize(text1.toLowerCase());
  const tokens2 = tokenizer.tokenize(text2.toLowerCase());

  const tfidf = new natural.TfIdf();

  tfidf.addDocument(tokens1.join(' '));
  tfidf.addDocument(tokens2.join(' '));

  let similarity = 0;

  tfidf.tfidfs(tokens1.join(' '), function (i, measure) {
    similarity = measure;
  });

  return similarity;
}

module.exports = getSimilarity;