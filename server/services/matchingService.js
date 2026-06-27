/**
 * Item Matching Service
 * Uses TF-IDF-style keyword overlap + category + date proximity
 * to score potential matches between lost and found items.
 * No external API required — pure Node.js.
 */

// Common words to ignore in scoring
const STOP_WORDS = new Set([
  'a','an','the','is','was','are','were','be','been','being',
  'have','has','had','do','does','did','will','would','could',
  'should','may','might','shall','can','need','dare','ought',
  'and','but','or','nor','for','yet','so','if','then','else',
  'when','where','who','what','how','why','which','that','this',
  'these','those','my','your','his','her','its','our','their',
  'in','on','at','by','to','of','up','as','it','i','me','we',
  'item','lost','found','please','thank','help',
]);

// Extract meaningful keywords from text
const tokenize = (text = '') => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !STOP_WORDS.has(w));
};

// Jaccard similarity between two keyword sets
const jaccardSimilarity = (setA, setB) => {
  if (!setA.size || !setB.size) return 0;
  const intersection = new Set([...setA].filter(w => setB.has(w)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
};

// Score a single pair: lost item vs found item
const scorePair = (lostItem, foundItem) => {
  let score = 0;
  const reasons = [];

  // 1. Category match (high weight)
  if (lostItem.category === foundItem.category) {
    score += 40;
    reasons.push(`Same category: ${lostItem.category}`);
  }

  // 2. Title keyword similarity
  const lostTitleWords  = new Set(tokenize(lostItem.title));
  const foundTitleWords = new Set(tokenize(foundItem.title));
  const titleSim = jaccardSimilarity(lostTitleWords, foundTitleWords);
  if (titleSim > 0) {
    const titleScore = Math.round(titleSim * 30);
    score += titleScore;
    if (titleScore >= 10) reasons.push('Similar title keywords');
  }

  // 3. Description keyword similarity
  const lostDescWords  = new Set(tokenize(lostItem.description));
  const foundDescWords = new Set(tokenize(foundItem.description));
  const descSim = jaccardSimilarity(lostDescWords, foundDescWords);
  if (descSim > 0) {
    const descScore = Math.round(descSim * 20);
    score += descScore;
    if (descScore >= 5) reasons.push('Similar description');
  }

  // 4. Location proximity (if both have coordinates)
  if (
    lostItem.location?.lat && lostItem.location?.lng &&
    foundItem.location?.lat && foundItem.location?.lng
  ) {
    const dist = haversineKm(
      lostItem.location.lat, lostItem.location.lng,
      foundItem.location.lat, foundItem.location.lng
    );
    if (dist < 1)       { score += 15; reasons.push('Very close location (< 1km)'); }
    else if (dist < 5)  { score += 10; reasons.push('Nearby location (< 5km)'); }
    else if (dist < 20) { score += 5;  reasons.push('Same general area (< 20km)'); }
  }

  // 5. Date proximity — found date near lost date
  if (lostItem.date && foundItem.date) {
    const daysDiff = Math.abs(
      (new Date(foundItem.date) - new Date(lostItem.date)) / (1000 * 60 * 60 * 24)
    );
    if (daysDiff <= 1)  { score += 10; reasons.push('Found same day'); }
    else if (daysDiff <= 7)  { score += 7; reasons.push('Found within a week'); }
    else if (daysDiff <= 30) { score += 3; reasons.push('Found within a month'); }
  }

  // 6. Location name overlap
  if (lostItem.location?.name && foundItem.location?.name) {
    const lostLocWords  = new Set(tokenize(lostItem.location.name));
    const foundLocWords = new Set(tokenize(foundItem.location.name));
    const locSim = jaccardSimilarity(lostLocWords, foundLocWords);
    if (locSim > 0.2) {
      score += Math.round(locSim * 15);
      reasons.push('Similar location name');
    }
  }

  return { score: Math.min(score, 100), reasons };
};

// Haversine distance in km
const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Find top matches for a given item
 * @param {Object} targetItem  - The item to find matches for
 * @param {Array}  candidates  - Array of items to compare against
 * @param {number} limit       - Max results to return
 * @param {number} minScore    - Minimum score threshold (0-100)
 */
const findMatches = (targetItem, candidates, limit = 5, minScore = 20) => {
  const results = candidates
    .filter(c => c._id.toString() !== targetItem._id?.toString())
    .map(candidate => {
      const { score, reasons } = targetItem.type === 'lost'
        ? scorePair(targetItem, candidate)   // lost vs found
        : scorePair(candidate, targetItem);  // found item: compare as if it's the lost one
      return { item: candidate, score, reasons };
    })
    .filter(r => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return results;
};

module.exports = { findMatches, scorePair };
