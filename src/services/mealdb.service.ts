export interface MealIngredient {
  name: string;
  measure: string;
}

export interface MealDbRecipe {
  mealdbId: string;
  name: string;
  imageUrl: string | null;
  category: string | null;
  area: string | null;
  videoUrl: string | null;
  steps: string[];
  ingredients: MealIngredient[];
}

type RawMeal = Record<string, string | null | undefined>;

interface MealsApiResponse {
  meals: RawMeal[] | null;
}

interface CategoriesApiResponse {
  meals: Array<{ strCategory?: string | null }> | null;
}

function baseUrl(): string {
  return (process.env.MEALDB_BASE_URL ?? 'https://www.themealdb.com/api/json/v1/1').replace(/\/+$/, '');
}

function cleanText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function parseInstructions(raw: string | null | undefined): string[] {
  const cleaned = cleanText(raw);
  if (!cleaned) {
    return [];
  }
  const lines = cleaned
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\d+[.)]\s*/, '').trim())
    .filter((line) => line.length > 0 && !/^step\s+\d+$/i.test(line));
  return lines.length > 0 ? lines : [cleaned];
}

export function mapRawMeal(raw: RawMeal): MealDbRecipe | null {
  const mealdbId = cleanText(raw.idMeal);
  const name = cleanText(raw.strMeal);
  if (!mealdbId || !name) {
    return null;
  }

  const ingredients: MealIngredient[] = [];
  for (let i = 1; i <= 20; i += 1) {
    const ing = cleanText(raw[`strIngredient${i}`]);
    if (ing) {
      ingredients.push({
        name: ing,
        measure: cleanText(raw[`strMeasure${i}`]) ?? '',
      });
    }
  }

  return {
    mealdbId,
    name,
    imageUrl: cleanText(raw.strMealThumb),
    category: cleanText(raw.strCategory),
    area: cleanText(raw.strArea),
    videoUrl: cleanText(raw.strYoutube),
    steps: parseInstructions(raw.strInstructions),
    ingredients,
  };
}

async function fetchJson<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${baseUrl()}/${path}`, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`TheMealDB returned HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export const mealDbService = {
  async getRandomMeal(): Promise<MealDbRecipe | null> {
    const data = await fetchJson<MealsApiResponse>('random.php');
    const first = data.meals?.[0];
    return first ? mapRawMeal(first) : null;
  },
  async lookupMeal(mealdbId: string): Promise<MealDbRecipe | null> {
    const data = await fetchJson<MealsApiResponse>(`lookup.php?i=${encodeURIComponent(mealdbId)}`);
    const first = data.meals?.[0];
    return first ? mapRawMeal(first) : null;
  },
  async listCategories(): Promise<string[]> {
    const data = await fetchJson<CategoriesApiResponse>('list.php?c=list');
    return (data.meals ?? [])
      .map((item) => cleanText(item.strCategory))
      .filter((name): name is string => name !== null);
  },
};
