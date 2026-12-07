import { cost, norm } from './format';
import { findIng } from './recipes';

// Calcule ce qu'il manque pour les repas (avec recette, pas encore cuisinés) d'une semaine.
// Le stock est « consommé » dans l'ordre chronologique des repas : la liste par recette
// et la liste de la semaine donnent donc exactement le même total.
export function computeShopping(state, weekStart) {
  const week = state.plan[weekStart] || {};
  const keys = Object.keys(week).sort(); // "0-midi" < "0-soir" < "1-midi" ...

  const remaining = {};
  state.ingredients.forEach((i) => {
    remaining[norm(i.name)] = (remaining[norm(i.name)] || 0) + i.qty;
  });

  const byMeal = [];
  const agg = {};

  for (const key of keys) {
    const meal = week[key];
    if (!meal.recipeId || meal.cooked) continue;
    const recipe = state.recipes.find((r) => r.id === meal.recipeId);
    if (!recipe) continue;
    const factor = meal.servings / recipe.servings;
    const lines = [];

    for (const l of recipe.ingredients) {
      const n = norm(l.name);
      const need = l.qty * factor;
      const have = remaining[n] || 0;
      const take = Math.min(have, need);
      remaining[n] = have - take;
      const miss = need - take;
      if (miss > 1e-6) {
        const ing = findIng(state.ingredients, l.name);
        const price = ing ? ing.price : 0;
        lines.push({
          key: n,
          name: l.name,
          type: l.type,
          qty: miss,
          price,
          cost: cost(miss, l.type, price),
        });
        agg[n] = agg[n] || { key: n, name: l.name, type: l.type, qty: 0 };
        agg[n].qty += miss;
      }
    }
    byMeal.push({ key, title: recipe.title, servings: meal.servings, lines });
  }

  const byIngredient = Object.values(agg)
    .map((a) => {
      const ing = findIng(state.ingredients, a.name);
      const price = ing ? ing.price : 0;
      const qty = a.type === 'piece' ? Math.ceil(a.qty - 1e-6) : a.qty;
      return { ...a, qty, price, cost: cost(qty, a.type, price) };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  return { byMeal, byIngredient };
}
