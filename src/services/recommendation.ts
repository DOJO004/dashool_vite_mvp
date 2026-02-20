import type { Cocktail, Ingredient } from '../types/cocktail';

export type RecommendationStatus = 'can_make' | 'almost' | 'missing';

export type CocktailRecommendation = {
  status: RecommendationStatus;
  missingIngredients: string[];
  requiredIngredients: string[];
};

function isOptionalIngredient(ingredient: Ingredient): boolean {
  const unit = (ingredient.unit || '').toLowerCase();
  const type = (ingredient.type || '').toLowerCase();
  return unit.includes('optional') || type.includes('garnish') || type.includes('optional');
}

export function normalizeIngredientName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function extractRequiredIngredientNames(cocktail: Cocktail): string[] {
  const dedup = new Set<string>();
  const result: string[] = [];

  cocktail.ingredients.forEach((ingredient) => {
    if (!ingredient.name || isOptionalIngredient(ingredient)) return;

    const normalized = normalizeIngredientName(ingredient.name);
    if (!normalized || dedup.has(normalized)) return;

    dedup.add(normalized);
    result.push(ingredient.name);
  });

  return result;
}

export function buildRecommendation(
  cocktail: Cocktail,
  inventoryNormalized: Set<string>,
): CocktailRecommendation {
  const requiredIngredients = extractRequiredIngredientNames(cocktail);

  const missingIngredients = requiredIngredients.filter(
    (name) => !inventoryNormalized.has(normalizeIngredientName(name)),
  );

  let status: RecommendationStatus = 'missing';
  if (missingIngredients.length === 0) {
    status = 'can_make';
  } else if (missingIngredients.length <= 1) {
    status = 'almost';
  }

  return {
    status,
    missingIngredients,
    requiredIngredients,
  };
}
