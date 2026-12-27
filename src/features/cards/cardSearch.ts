import type { FilterCriteria, PromptCard } from '../../types';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * Computes bounded Damerau-Levenshtein edit distance (supports adjacent swaps,
 * single-char typos, insertions, and deletions).
 */
export function editDistance(a: string, b: string, maxDist = 2): number {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: la + 1 }, () => new Array(lb + 1).fill(0));
  for (let i = 0; i <= la; i += 1) dp[i][0] = i;
  for (let j = 0; j <= lb; j += 1) dp[0][j] = j;

  for (let i = 1; i <= la; i += 1) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lb; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }

  return dp[la][lb];
}

function getAllowedTypos(queryTokenLen: number): number {
  if (queryTokenLen <= 3) return 0;
  if (queryTokenLen <= 6) return 1;
  return 2;
}

function tokenMatchesText(queryToken: string, fieldRaw: string, fieldTokens: string[]): boolean {
  // Exact or partial substring match anywhere inside title/prompt/effect
  if (fieldRaw.includes(queryToken)) return true;

  const maxTypos = getAllowedTypos(queryToken.length);
  if (maxTypos === 0) return false;

  for (const word of fieldTokens) {
    if (word.startsWith(queryToken)) return true;
    // Allow typo match against full word OR same-length prefix for partial typing
    if (editDistance(queryToken, word, maxTypos) <= maxTypos) return true;
    if (word.length > queryToken.length) {
      const prefix = word.slice(0, queryToken.length);
      if (editDistance(queryToken, prefix, maxTypos) <= maxTypos) return true;
    }
  }
  return false;
}

/**
 * Matches strictly across title (label), prompt, and effect text.
 * Supports partial words, any order, any case, and small typos.
 */
export function matchesCardSearch(card: PromptCard, rawQuery: string): boolean {
  const queryTokens = tokenize(rawQuery);
  if (queryTokens.length === 0) return true;

  const combinedRaw = `${card.label} ${card.prompt} ${card.effect}`.toLowerCase();
  const fieldTokens = tokenize(combinedRaw);

  return queryTokens.every((qt) => tokenMatchesText(qt, combinedRaw, fieldTokens));
}

export function filterCards(cards: PromptCard[], criteria: FilterCriteria): PromptCard[] {
  const q = criteria.search.trim();
  return [...cards]
    .sort((a, b) => a.order - b.order)
    .filter((card) => {
      if (criteria.side !== 'all' && card.side !== criteria.side) return false;
      if (criteria.type !== 'all' && card.type !== criteria.type) return false;
      if (criteria.categoryFilter) {
        if (card.side !== criteria.categoryFilter.side) return false;
        if (
          card.category.trim().toLowerCase() !==
          criteria.categoryFilter.category.trim().toLowerCase()
        ) {
          return false;
        }
        if (
          criteria.categoryFilter.subCategory !== undefined &&
          card.subCategory.trim().toLowerCase() !==
            criteria.categoryFilter.subCategory.trim().toLowerCase()
        ) {
          return false;
        }
      }
      if (q && !matchesCardSearch(card, q)) return false;
      return true;
    });
}

export function formatSearchMatchLabel(count: number, query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return '';
  return `${count} ${count === 1 ? 'card matches' : 'cards match'} "${trimmed}"`;
}
