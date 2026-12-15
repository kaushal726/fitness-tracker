/* Local search over the food list. Understands aliases, word order ("chilli chicken" =
 * "chicken chilli"), prefixes while typing, and small spelling differences.
 * Ranking: exact > alias > prefix > word match > fuzzy, then commonly eaten foods, the
 * user's favourites and recents, and shorter names first. A branded product does not
 * outrank the plain food unless the brand was typed.
 */
import popular from "../../data/popular-foods.json" with { type: "json" };
import { getAllFoods, getFoodById } from "./registry.ts";
import { buildVocabulary, isTrustedWord, repairOptions, type Vocabulary } from "./searchRepair.ts";
import { boundedDistance, normalizeForSearch, SPELLING_VARIANTS, stem, tokenizeForSearch } from "./text.ts";
import type { Food } from "./types.ts";

const DEFAULT_LIMIT = 20;
const MIN_FUZZY_LENGTH = 5;
const LONG_WORD_LENGTH = 7;
const MIN_SUBSTRING_LENGTH = 3;

const SCORE = {
  exactName: 1000,
  exactAlias: 900,
  /** Same words, but one is singular and the other plural: just below the spelling typed, so it never displaces it. */
  singularSlip: 10,
  namePrefix: 530,
  /** Below a whole-word match in the name, so a "Veg Sandwich" beats a food that only lists "sandwich bread" as a nickname. */
  aliasPrefix: 450,
  /** The typed text stops inside a longer word of the name ("pane" in "paneer"): it is still being typed, so weaker than a whole-word match. */
  partialWordPrefix: 470,
  wordMatchBase: 200,
  wordMatchPerLevel: 3,
  popularMax: 60,
  favorite: 50,
  recentMax: 40,
  recentStep: 2,
  /** The foods this person eats most come first, ahead even of an exact name match on a food they never eat. */
  frequentMax: 480,
  frequentStep: 6,
  categoryHit: 20,
  perNameChar: 0.3,
  /** Ready-made meals rank just below the single foods they are made of. */
  composite: 60,
  /** The typed words stand together, in order, in the name ("dairy milk" in "Cadbury Dairy Milk"): a better match than the same words scattered. */
  phraseInName: 60,
  /** A branded product when no brand was typed: the plain food comes first, so "banana" is a banana before it is a "Complan Banana". */
  brandedPenalty: 20,
  /** A branded product that lists the typed word as its own nickname ("chocolate" on a nutrition drink): just below a food named for it, above a loose match. */
  brandedExactAlias: 520,
} as const;

/** How well one typed word matched a food. Higher is better; 0 is no match. */
const LEVEL = { nameWord: 100, namePrefix: 90, aliasWord: 80, aliasPrefix: 70, textWord: 50, textPrefix: 40, nameSubstring: 30, fuzzy: 25, fuzzyOneSlip: 2, fuzzySameStart: 2 } as const;

const POPULARITY = new Map<string, number>((popular.ids as string[]).map((id, i, all) => [id, SCORE.popularMax * (1 - i / all.length)]));

interface Indexed {
  food: Food;
  name: string;
  nameWords: string[];
  aliases: string[];
  /** The name and each nickname with every word reduced to its singular, to meet a query typed as "veg momo" for "veg momos". */
  singularName: string;
  singularAliases: Set<string>;
  aliasWords: Set<string>;
  textWords: Set<string>;
  categoryWords: Set<string>;
  /** The words of the brand, empty for a plain food. */
  brandWords: Set<string>;
  /** True for a food of the built-in list, whose words nearWords() has already compared with a typed word. */
  inRegistry: boolean;
}

function index(food: Food, inRegistry = false): Indexed {
  const aliases = food.aliases.map(normalizeForSearch);
  return {
    food,
    name: normalizeForSearch(food.name),
    nameWords: tokenizeForSearch(food.name).map(stem),
    aliases,
    singularName: tokenizeForSearch(food.name).map(stem).join(" "),
    singularAliases: new Set(aliases.map((a) => a.split(" ").map(stem).join(" "))),
    aliasWords: new Set(aliases.flatMap((a) => a.split(" ")).map(stem)),
    textWords: new Set(tokenizeForSearch(food.searchableText).map(stem)),
    categoryWords: new Set(tokenizeForSearch(`${food.category} ${food.subCategory} ${food.cuisine}`).map(stem)),
    brandWords: new Set(tokenizeForSearch(food.brand ?? "").map(stem)),
    inRegistry,
  };
}

let baseIndex: Indexed[] | null = null;
const registryIndex = () => (baseIndex ??= getAllFoods().map((food) => index(food, true)));

let baseVocabulary: Vocabulary | null = null;
const vocabularyOf = (pool: Indexed[]): Vocabulary => buildVocabulary(pool.map((ix) => [...ix.nameWords, ...ix.aliasWords]), (word) => SKIPPABLE_WORDS.has(word) || PARTICLES.has(word), SPELLING_VARIANTS);

function maxDistance(word: string): number {
  if (word.length < MIN_FUZZY_LENGTH) return 0;
  return word.length >= LONG_WORD_LENGTH ? 2 : 1;
}

function hasPrefix(words: Iterable<string>, token: string): boolean {
  for (const w of words) if (w.startsWith(token)) return true;
  return false;
}

/** How near one word is to the typed one when it is a slip away: 0 when it is not. One slip beats two, and a word that starts the same
 * beats one that does not, since a slip rarely changes the first letter ("sabmar" is "sambar", not "tamar"). Stays below a whole-word match. */
function slipLevel(word: string, token: string, max: number): number {
  const distance = boundedDistance(token, word, max);
  if (distance > max) return 0;
  return LEVEL.fuzzy + (distance === 1 ? LEVEL.fuzzyOneSlip : 0) + (word[0] === token[0] ? LEVEL.fuzzySameStart : 0);
}

/** Every distinct word of the built-in list. A typed word is compared with these once, instead of with the words of each of 19,000 foods. */
let registryWords: string[] | null = null;
const distinctWords = (): string[] => (registryWords ??= [...new Set(registryIndex().flatMap((ix) => [...ix.nameWords, ...ix.aliasWords]))]);

const NEAR_CACHE_SIZE = 64;
const nearCache = new Map<string, Map<string, number>>();
/** The words of the built-in list that are a slip away from the typed word, each with how near; kept for the last few typed words, so typing on adds little. */
function nearWords(token: string): Map<string, number> {
  const kept = nearCache.get(token);
  if (kept) return kept;
  const near = new Map<string, number>();
  const max = maxDistance(token);
  if (max > 0) for (const word of distinctWords()) { const level = slipLevel(word, token, max); if (level > 0) near.set(word, level); }
  if (nearCache.size >= NEAR_CACHE_SIZE) nearCache.clear();
  nearCache.set(token, near);
  return near;
}

/** How near the closest of the food's words is to the typed one when it is a slip away: 0 when none is. */
function fuzzyLevel(ix: Indexed, token: string): number {
  const max = maxDistance(token);
  if (max === 0) return 0;
  const near = ix.inRegistry ? nearWords(token) : null;
  let best = 0;
  for (const words of [ix.nameWords, ix.aliasWords]) {
    for (const w of words) {
      const level = near ? near.get(w) ?? 0 : slipLevel(w, token, max);
      if (level > best) best = level;
    }
  }
  return best;
}

function tokenLevel(ix: Indexed, token: string, fuzzy = true): number {
  if (ix.nameWords.includes(token)) return LEVEL.nameWord;
  if (hasPrefix(ix.nameWords, token)) return LEVEL.namePrefix;
  if (ix.aliasWords.has(token)) return LEVEL.aliasWord;
  if (hasPrefix(ix.aliasWords, token)) return LEVEL.aliasPrefix;
  if (ix.textWords.has(token)) return LEVEL.textWord;
  if (hasPrefix(ix.textWords, token)) return LEVEL.textPrefix;
  if (token.length >= MIN_SUBSTRING_LENGTH && ix.nameWords.some((w) => w.includes(token))) return LEVEL.nameSubstring;
  return fuzzy ? fuzzyLevel(ix, token) : 0;
}

/** True when the food is a brand's product and none of the typed words is part of that brand. */
const isUnaskedBrand = (ix: Indexed, tokens: string[]): boolean => ix.brandWords.size > 0 && !tokens.some((t) => ix.brandWords.has(t));

/** True when the words stand next to each other, in this order, in the food's name. The last word may still be being typed ("corn sandwi"), and a word may be a slip away. */
function nameHasPhrase(nameWords: string[], tokens: string[], fuzzy: boolean): boolean {
  const last = tokens.length - 1;
  const sameWord = (word: string, token: string): boolean => word === token || (fuzzy && boundedDistance(token, word, maxDistance(token)) <= maxDistance(token) && maxDistance(token) > 0);
  for (let start = 0; start + tokens.length <= nameWords.length; start++) {
    if (tokens.every((t, i) => (i === last ? nameWords[start + i].startsWith(t) || sameWord(nameWords[start + i], t) : sameWord(nameWords[start + i], t)))) return true;
  }
  return false;
}

/** How well the food matches when every typed word is found in it somewhere; 0 when one is not. */
function wordMatchScore(ix: Indexed, tokens: string[], fuzzy: boolean): number {
  let total = 0;
  for (const token of tokens) {
    const level = tokenLevel(ix, token, fuzzy);
    if (level === 0) return 0;
    total += level;
  }
  const together = tokens.length > 1 && nameHasPhrase(ix.nameWords, tokens, fuzzy) ? SCORE.phraseInName : 0;
  return SCORE.wordMatchBase + (total / tokens.length) * SCORE.wordMatchPerLevel + together;
}

function baseScore(ix: Indexed, query: string, tokens: string[], fuzzy = true): number {
  // Singular and plural are the same food: "veg momo" is "Veg Momos", "egg" is "Eggs".
  const singular = tokens.join(" ");
  const aliasScore = isUnaskedBrand(ix, tokens) ? SCORE.brandedExactAlias : SCORE.exactAlias;
  if (ix.name === query) return SCORE.exactName;
  if (ix.aliases.includes(query)) return aliasScore;
  if (ix.singularName === singular) return SCORE.exactName - SCORE.singularSlip;
  if (ix.singularAliases.has(singular)) return aliasScore - SCORE.singularSlip;
  const endsWord = (text: string) => text.length === query.length || text[query.length] === " ";
  const words = wordMatchScore(ix, tokens, fuzzy);
  if (ix.name.startsWith(query) && endsWord(ix.name)) return SCORE.namePrefix;
  // The same, once plurals are set aside: "tiger prawn" begins "Tiger Prawns Jumbo", whole words, only just below "Tiger Prawn (Grilled)".
  if (ix.singularName.startsWith(singular) && (ix.singularName.length === singular.length || ix.singularName[singular.length] === " ")) return SCORE.namePrefix - SCORE.singularSlip;
  // The name starts with what was typed but the last word is still being typed ("corn sandwi"): no better than the same words in a looser
  // name, unless they also stand together, which the word score counts.
  if (ix.name.startsWith(query)) return Math.max(SCORE.partialWordPrefix, words);
  // A nickname that starts with the query never ranks a food below what its own name's words earn.
  if (ix.aliases.some((a) => a.startsWith(query) && endsWord(a))) return Math.max(SCORE.aliasPrefix, words);
  return words;
}

/** The commonly eaten foods, most common first. Needs the food data loaded. */
export function popularFoods(): Food[] {
  return (popular.ids as string[]).map((id) => getFoodById(id)).filter((f): f is Food => f !== undefined);
}

/** Foods of one category, the commonly eaten ones first, then the rest by name. For browsing without typing. */
export function browseCategory(category: string, extraFoods: Food[] = []): Food[] {
  return [...getAllFoods(), ...extraFoods]
    .filter((f) => f.category === category)
    .sort((a, b) => (POPULARITY.get(b.id) ?? 0) - (POPULARITY.get(a.id) ?? 0) || a.name.localeCompare(b.name));
}

export interface SearchOptions {
  limit?: number;
  category?: string;
  cuisine?: string;
  foodType?: Food["foodType"];
  tag?: string;
  /** Most recent first. */
  recentIds?: string[];
  /** The foods eaten most, the most eaten first. */
  frequentIds?: string[];
  favoriteIds?: string[];
  /** User-created foods, searched together with the built-in ones. */
  extraFoods?: Food[];
}

function passesFilters(food: Food, o: SearchOptions): boolean {
  return (!o.category || food.category === o.category)
    && (!o.cuisine || food.cuisine === o.cuisine)
    && (!o.foodType || food.foodType === o.foodType)
    && (!o.tag || food.tags.includes(o.tag));
}

/** Words that say how a food was made or how much of it, not what it is: "homemade curd", "1 katori dal". Only dropped when nothing matched them. */
const SKIPPABLE_WORDS: ReadonlySet<string> = new Set(
  ["one", "two", "three", "four", "five", "half", "quarter", "home", "homemade", "made", "fresh", "plain", "normal", "regular", "extra", "some", "my", "own", "the", "a", "an", "of", "with", "and", "small", "medium", "large", "big", "bowl", "katori", "cup", "glass", "plate", "piece", "slice", "spoon", "tbsp", "tsp", "gram", "g", "ml", "kg", "litre", "liter", "serving", "portion"].map(stem),
);
/** Hindi words that only join the others ("besan ka chilla", "bhindi ki sabzi", "aloo ke parathe"): they say nothing about which food. */
const PARTICLES: ReadonlySet<string> = new Set(["ka", "ki", "ke", "wala", "wali", "wale", "waala", "waali"]);
const withoutParticles = (words: string[]): string[] => {
  const content = words.filter((w) => !PARTICLES.has(w));
  return content.length > 0 ? content : words;
};
/** How many, in Hindi ("do roti", "teen chapati"): never part of a food's name, so dropped before searching. */
const COUNT_WORDS: ReadonlySet<string> = new Set(["ek", "do", "teen", "chaar", "paanch", "panch", "chhe", "aadha", "adha"]);
const QUANTITY = /^\d+(?:[.,]\d+)?$/;
const isSkippable = (token: string): boolean => SKIPPABLE_WORDS.has(token) || QUANTITY.test(token);

export interface SearchOutcome {
  foods: Food[];
  /** True when no food matched every word, so these are the closest matches instead. */
  closest: boolean;
  /** Set when a word nobody has was read as another ("wet sandwich" as "veg sandwich"): what was searched in its place. */
  corrected?: string;
}

/** The most readings of a query tried together; each unknown word multiplies them. */
const MAX_READINGS = 12;
/** Fewer matches than this for a query with a descriptor word and the plain food is added after them. */
const FEW_MATCHES = 5;

/** Every way to read the query, each doubtful word as typed or as one of its likely meanings; the likeliest first. */
function readings(tokens: string[], doubtful: Set<string>, vocabulary: Vocabulary): string[][] {
  let all: string[][] = [[]];
  for (const token of tokens) {
    const options = doubtful.has(token) ? [[token], ...repairOptions(token, vocabulary)] : [[token]];
    all = all.flatMap((soFar) => options.map((option) => [...soFar, ...option])).slice(0, MAX_READINGS);
  }
  return all;
}

export function searchFoodDetailed(query: string, options: SearchOptions = {}): SearchOutcome {
  const typed = normalizeForSearch(query).split(" ");
  const counted = typed.filter((w) => !COUNT_WORDS.has(w));
  let q = (counted.length > 0 ? counted : typed).join(" ");
  if (!q) return { foods: [], closest: false };
  let tokens = withoutParticles(q.split(" ")).map(stem);
  const favorites = new Set(options.favoriteIds);
  const recents = new Map((options.recentIds ?? []).map((id, i) => [id, i]));
  const frequent = new Map((options.frequentIds ?? []).map((id, i) => [id, i]));
  const pool = options.extraFoods?.length ? [...registryIndex(), ...options.extraFoods.map((food) => index(food))] : registryIndex();
  const allowed = (ix: Indexed): boolean => passesFilters(ix.food, options);

  /** The pool ranked by `base` (0 = no match), then by how common, favourite and recent a food is, and by a shorter name. */
  const rankScored = (words: string[], base: (ix: Indexed) => number): { food: Food; score: number; match: number }[] => {
    const scored: { food: Food; score: number; match: number }[] = [];
    for (const ix of pool) {
      if (!allowed(ix)) continue;
      const b = base(ix);
      if (b === 0) continue;
      const recentRank = recents.get(ix.food.id);
      const frequentRank = frequent.get(ix.food.id);
      const score = b
        + (POPULARITY.get(ix.food.id) ?? 0)
        + (favorites.has(ix.food.id) ? SCORE.favorite : 0)
        + (recentRank === undefined ? 0 : Math.max(0, SCORE.recentMax - recentRank * SCORE.recentStep))
        + (frequentRank === undefined ? 0 : Math.max(0, SCORE.frequentMax - frequentRank * SCORE.frequentStep))
        + (words.some((t) => ix.categoryWords.has(t)) ? SCORE.categoryHit : 0)
        - (ix.food.type === "composite" ? SCORE.composite : 0)
        - (isUnaskedBrand(ix, words) ? SCORE.brandedPenalty : 0)
        - ix.name.length * SCORE.perNameChar;
      scored.push({ food: ix.food, score, match: b });
    }
    scored.sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name));
    return scored.slice(0, options.limit ?? DEFAULT_LIMIT);
  };
  const rank = (words: string[], base: (ix: Indexed) => number): Food[] => rankScored(words, base).map((s) => s.food);
  const everyWord = (text: string, words: string[], fuzzy = true): Food[] => rank(words, (ix) => baseScore(ix, text, words, fuzzy));

  /** "fresh curd" matches a few branded foods; the plain food the descriptor only describes ("curd") follows them. */
  const withPlainFood = (matches: Food[]): Food[] => {
    const core = tokens.filter((t) => !isSkippable(t));
    if (matches.length >= FEW_MATCHES || core.length === 0 || core.length === tokens.length) return matches;
    const extra = everyWord(core.join(" "), core).filter((f) => !matches.some((m) => m.id === f.id));
    return [...matches, ...extra].slice(0, options.limit ?? DEFAULT_LIMIT);
  };
  let found = everyWord(q, tokens);
  // "2 egg", "3 roti": a number is how many, unless the food's own name starts with what was typed ("chicken 65").
  const wanted = tokens.filter((t) => !QUANTITY.test(t));
  const isNamedSo = (food: Food): boolean => [food.name, ...food.aliases].some((n) => normalizeForSearch(n).startsWith(q));
  if (found.length > 0 && wanted.length < tokens.length && wanted.some((t) => !isSkippable(t)) && !isNamedSo(found[0])) {
    tokens = wanted;
    q = wanted.join(" ");
    found = everyWord(q, tokens);
  }
  if (found.length > 0) return { foods: withPlainFood(found), closest: false };

  // A word few foods have may be a mishearing or another spelling ("wet sandwich", "bindi"): search what it was likely meant to be.
  const vocabulary = options.extraFoods?.length ? vocabularyOf(pool) : (baseVocabulary ??= vocabularyOf(pool));
  const doubtful = new Set(tokens.filter((t) => !isSkippable(t) && !isTrustedWord(vocabulary, t)));
  if (doubtful.size > 0) {
    // The first reading (every word as typed) is what already found nothing. Each other reading is tried and the one whose best food
    // matches best wins, the likelier reading first on a tie: a reading that only finds a loose match ("free toor") must not beat the one
    // that finds the food by name ("fresh toor").
    let best: { reading: string[]; found: { food: Food; score: number; match: number }[]; match: number } | null = null;
    for (const reading of readings(tokens, doubtful, vocabulary).slice(1)) {
      const found = rankScored(reading, (ix) => baseScore(ix, reading.join(" "), reading, false));
      // How well the best food matches the words, before how common the food is: a popular food must not make a loose reading win.
      const match = found.reduce((top, f) => Math.max(top, f.match), 0);
      if (found.length > 0 && (best === null || match > best.match)) best = { reading, found, match };
    }
    if (best) return { foods: best.found.map((f) => f.food), closest: false, corrected: best.reading.join(" ") };
  }
  if (tokens.length < 2) return { foods: [], closest: false };

  // Nothing matched every word ("homemade curd"): leave out words that only describe, and words no food has, and search the rest.
  const known = tokens.filter((t) => !isSkippable(t) && pool.some((ix) => allowed(ix) && tokenLevel(ix, t) > 0));
  if (known.length === 0) return { foods: [], closest: false };
  const rest = everyWord(known.join(" "), known);
  if (rest.length > 0) return { foods: rest, closest: true };
  const some = rank(known, (ix) => {
    const levels = known.map((t) => tokenLevel(ix, t)).filter((l) => l > 0);
    return levels.length === 0 ? 0 : (levels.length / known.length) * SCORE.wordMatchBase + (levels.reduce((a, b) => a + b, 0) / levels.length) * SCORE.wordMatchPerLevel;
  });
  return { foods: some, closest: some.length > 0 };
}

export function searchFood(query: string, options: SearchOptions = {}): Food[] {
  return searchFoodDetailed(query, options).foods;
}
