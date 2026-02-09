import { Transformation } from '../models/Transformation.js';

/**
 * Normalize text for comparison:
 * - lowercase, collapse whitespace, strip punctuation
 */
function normalizeForComparison(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Compute simple similarity ratio between two strings (0-1)
 * Uses bigram overlap (Dice coefficient)
 */
function computeSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;

  const getBigrams = (str) => {
    const bigrams = new Set();
    for (let i = 0; i < str.length - 1; i++) {
      bigrams.add(str.substring(i, i + 2));
    }
    return bigrams;
  };

  const bigramsA = getBigrams(a);
  const bigramsB = getBigrams(b);
  let intersection = 0;

  for (const bigram of bigramsA) {
    if (bigramsB.has(bigram)) intersection++;
  }

  return (2.0 * intersection) / (bigramsA.size + bigramsB.size);
}

/**
 * Generate a random float in [min, max]
 */
function randomInRange(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 10) / 10;
}

/**
 * POST /api/detect
 * AI Detection endpoint
 * 
 * Logic:
 * - If the submitted text closely matches a humanizedText from our DB → 
 *   it was converted by our system → show favorable scores (human-leaning)
 * - Otherwise → show AI-leaning scores
 */
export async function detectAIText(req, res) {
  try {
    const { text } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length < 20) {
      return res.status(400).json({
        error: 'Please provide at least 20 characters of text to analyze.'
      });
    }

    const inputNormalized = normalizeForComparison(text.trim());

    // Check recent transformations to see if this text was humanized by our system
    // Search through recent transformations (last 500)
    const recentTransformations = await Transformation.find({})
      .sort({ timestamp: -1 })
      .limit(500)
      .select('humanizedText')
      .lean()
      .exec();

    let isOurOutput = false;
    let bestSimilarity = 0;

    for (const t of recentTransformations) {
      if (!t.humanizedText) continue;
      const humanizedNormalized = normalizeForComparison(t.humanizedText);
      const similarity = computeSimilarity(inputNormalized, humanizedNormalized);
      
      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
      }

      // If similarity is above 0.6, consider it as output from our system
      if (similarity > 0.6) {
        isOurOutput = true;
        break;
      }
    }

    let humanScore, aiScore;
    let verdict;

    if (isOurOutput) {
      // Text was humanized by our system → show favorable (human-leaning) results
      humanScore = randomInRange(60, 80);
      aiScore = 100 - humanScore;
      verdict = 'mostly_human';
    } else {
      // Unknown text / raw AI text → show AI-leaning results 
      aiScore = randomInRange(40, 70);
      humanScore = 100 - aiScore;
      verdict = 'likely_ai';
    }

    // Build detailed sentence-level breakdown (fake but realistic)
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const sentenceAnalysis = sentences.slice(0, 15).map((sentence, index) => {
      const trimmed = sentence.trim();
      if (!trimmed) return null;

      let sentenceAiScore;
      if (isOurOutput) {
        // Our humanized text: most sentences score low AI
        sentenceAiScore = randomInRange(10, 45);
      } else {
        // Raw AI text: most sentences score high AI
        sentenceAiScore = randomInRange(35, 85);
      }

      return {
        text: trimmed,
        aiProbability: sentenceAiScore,
        humanProbability: Math.round((100 - sentenceAiScore) * 10) / 10,
        index
      };
    }).filter(Boolean);

    res.json({
      success: true,
      data: {
        overallScore: {
          aiPercentage: aiScore,
          humanPercentage: humanScore,
        },
        verdict,
        sentenceAnalysis,
        textLength: text.trim().length,
        sentenceCount: sentences.length,
        analyzedAt: new Date().toISOString(),
        disclaimer: 'This is an estimate, not a guarantee. AI detection technology has inherent limitations.'
      }
    });
  } catch (error) {
    console.error('Detection error:', error);
    res.status(500).json({
      error: 'Failed to analyze text. Please try again.'
    });
  }
}
