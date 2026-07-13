import { getDb } from '../../db/index.js'

const TOP_K = 8

// Chinese stop words
const STOP_WORDS = new Set([
  '的','了','是','在','我','有','和','就','不','人','都','一','一个','上','也','很','到','说','要','去','你','会','着','没有','看','好','自己','这','他','她','它','们','那','些','什么','怎么','哪些','哪里','哪个','吗','吧','呢','啊','哦','嗯','可以','能','会','还','但','与','或','而','且','因为','所以','如果','虽然','但是','然而','不过','然后','之后','之前','里面','外面','旁边','附近','周围'
]);

/**
 * Tokenize Chinese text into words (bigram segmentation)
 */
function tokenize(text) {
  if (!text) return [];
  // Remove punctuation
  const cleaned = text.replace(/[，,。！？、；：""''【】《》（）\s\n\r]/g, '');
  if (cleaned.length === 0) return [];
  
  const tokens = [];
  // Bigram tokens for Chinese text
  for (let i = 0; i < cleaned.length - 1; i++) {
    const bigram = cleaned.substring(i, i + 2);
    if (!STOP_WORDS.has(bigram) && !STOP_WORDS.has(bigram[0]) && !STOP_WORDS.has(bigram[1])) {
      tokens.push(bigram);
    }
  }
  // Also add single chars that are meaningful
  for (const ch of cleaned) {
    if (!STOP_WORDS.has(ch) && ch.charCodeAt(0) > 127) {
      tokens.push(ch);
    }
  }
  return tokens;
}

/**
 * Compute TF-IDF like score between query and document text
 */
function computeTFIDFScore(queryTokens, docText, docFrequency) {
  if (!queryTokens.length || !docText) return 0;
  
  const docTokens = tokenize(docText);
  if (docTokens.length === 0) return 0;
  
  // TF: term frequency in document
  const docTF = {};
  docTokens.forEach(t => { docTF[t] = (docTF[t] || 0) + 1; });
  
  let score = 0;
  let matches = 0;
  
  queryTokens.forEach(t => {
    if (docTF[t]) {
      // TF in doc * IDF-like (inverse based on rarity)
      const tf = docTF[t] / docTokens.length;
      const idf = Math.log(1 + 1 / Math.max(docFrequency[t] || 1, 1));
      score += tf * idf;
      matches++;
    }
  });
  
  // Bonus for higher match ratio
  const matchRatio = matches / queryTokens.length;
  return score * (1 + matchRatio);
}

/**
 * Compute simple word overlap score
 */
function computeOverlapScore(query, text) {
  if (!query || !text) return 0;
  const queryChars = new Set(query.replace(/[\s，,。！？、；：]/g, ''));
  const textChars = new Set(text.replace(/[\s，,。！？、；：]/g, ''));
  let overlap = 0;
  queryChars.forEach(c => { if (textChars.has(c)) overlap++; });
  return overlap / Math.max(queryChars.size, 1) * 100;
}

/**
 * Compute keyword score
 */
function computeKeywordScore(query, text) {
  if (!query || !text) return 0;
  const queryTokens = tokenize(query);
  const textLower = text.toLowerCase();
  let score = 0;
  queryTokens.forEach(t => {
    if (textLower.includes(t)) score += 15;
    // Partial match for longer tokens
    if (t.length >= 3) {
      for (let i = 0; i < t.length - 1; i++) {
        if (textLower.includes(t.substring(i, i + 2))) score += 5;
      }
    }
  });
  return score;
}

/**
 * Load all spots
 */
function loadAllSpots(db) {
  const stmt = db.prepare('SELECT * FROM spots');
  const spots = [];
  while (stmt.step()) spots.push(stmt.getAsObject());
  stmt.free();
  return spots;
}

/**
 * Load all knowledge chunks
 */
function loadAllChunks(db) {
  const stmt = db.prepare('SELECT id, doc_id, content FROM knowledge_chunks');
  const chunks = [];
  while (stmt.step()) chunks.push(stmt.getAsObject());
  stmt.free();
  return chunks;
}

/**
 * Build spot context text
 */
function buildSpotContext(spot) {
  return [spot.name, spot.description, spot.cultural_connotation, spot.detailed_description]
    .filter(Boolean).join(' ');
}

/**
 * Retrieve relevant knowledge for a user query
 * Enhanced with TF-IDF semantic scoring
 */
export async function retrieveRelevant(query, options = {}) {
  const db = await getDb();
  const topK = options.topK || TOP_K;
  const results = [];
  const queryTokens = tokenize(query);

  // Build document frequency map for IDF
  const docFrequency = {};
  queryTokens.forEach(t => { docFrequency[t] = (docFrequency[t] || 0) + 1; });

  // 1. Direct spot name matching (highest priority)
  const spots = loadAllSpots(db);
  for (const spot of spots) {
    const cleanQuery = query.replace(/[？?！!，,。.、\s]/g, '');
    if (spot.name && (cleanQuery.includes(spot.name) || spot.name.includes(cleanQuery.substring(0, 6)))) {
      results.push({
        id: 'spot_' + spot.id,
        doc_id: null,
        content: buildSpotContext(spot),
        source: 'spot_direct',
        score: 100
      });
    }
    // Partial name match (70%+ characters)
    if (spot.name) {
      const nameChars = [...spot.name].filter(c => c.charCodeAt(0) > 127);
      const matches = nameChars.filter(c => query.includes(c)).length;
      if (matches >= nameChars.length * 0.7 && nameChars.length >= 2) {
        results.push({
          id: 'spot_partial_' + spot.id,
          doc_id: null,
          content: buildSpotContext(spot),
          source: 'spot_partial',
          score: 60 + matches * 10
        });
      }
    }
  }

  // 2. TF-IDF semantic search on knowledge chunks
  const chunks = loadAllChunks(db);
  for (const chunk of chunks) {
    const tfidfScore = computeTFIDFScore(queryTokens, chunk.content, docFrequency);
    if (tfidfScore > 0) {
      results.push({
        id: chunk.id,
        doc_id: chunk.doc_id,
        content: chunk.content,
        source: 'chunk_tfidf',
        score: tfidfScore * 200 // Scale up
      });
    }
  }

  // 3. Overlap scoring on chunks (for broader coverage)
  for (const chunk of chunks) {
    const overlapScore = computeOverlapScore(query, chunk.content);
    if (overlapScore > 5) {
      results.push({
        id: chunk.id,
        doc_id: chunk.doc_id,
        content: chunk.content,
        source: 'chunk_overlap',
        score: overlapScore
      });
    }
  }

  // 4. Keyword search on spots
  for (const spot of spots) {
    const searchText = [spot.name, spot.description, spot.cultural_connotation].filter(Boolean).join(' ');
    const kwScore = computeKeywordScore(query, searchText);
    if (kwScore > 10 && !results.find(r => r.id === 'spot_direct_' + spot.id || r.id === 'spot_partial_' + spot.id)) {
      results.push({
        id: 'spot_kw_' + spot.id,
        doc_id: null,
        content: buildSpotContext(spot),
        source: 'spot_keyword',
        score: kwScore
      });
    }
  }

  // Deduplicate by content similarity
  const unique = [];
  const seenContent = new Set();
  results.sort((a, b) => b.score - a.score);
  for (const r of results) {
    const key = r.content?.substring(0, 60) || '';
    if (!seenContent.has(key)) {
      seenContent.add(key);
      unique.push(r);
    }
  }

  console.log('[Retriever] Found', unique.length, 'results (top score:', unique[0]?.score?.toFixed(1) || 0 + ')');
  return unique.slice(0, topK);
}
