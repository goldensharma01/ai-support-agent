import type { RagCitation } from "@/lib/rag/grounded-answer";

/** Max cosine distance (pgvector <=>) for a chunk to count as useful context. */
const MAX_USEFUL_DISTANCE = 0.42;

const INSUFFICIENT_PATTERNS = [
  /do not have enough/i,
  /don't have enough/i,
  /insufficient/i,
  /not enough documented/i,
  /no matching knowledge/i,
  /cannot find.*information/i,
  /unable to find/i,
  /main nahi.*pata/i,
  /documented information nahi/i,
];

export type AnswerEvaluation = {
  answered: boolean;
  reason: string;
};

export function evaluateAnswer(
  answer: string,
  citations: RagCitation[],
  matchCount: number,
): AnswerEvaluation {
  if (matchCount === 0 || citations.length === 0) {
    return { answered: false, reason: "no_knowledge_matches" };
  }

  const bestDistance = Math.min(...citations.map((c) => c.distance));
  if (bestDistance > MAX_USEFUL_DISTANCE) {
    return { answered: false, reason: "weak_retrieval" };
  }

  if (INSUFFICIENT_PATTERNS.some((re) => re.test(answer))) {
    return { answered: false, reason: "model_insufficient_reply" };
  }

  return { answered: true, reason: "grounded" };
}
