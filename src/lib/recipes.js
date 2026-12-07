import { cost, norm } from './format';

export const findIng = (ings, name) => ings.find((i) => norm(i.name) === norm(name));

// Prix estimé d'une recette d'après la base d'ingrédients
export function recipeCost(recipe, ings, factor = 1) {
  return recipe.ingredients.reduce((total, l) => {
    const ing = findIng(ings, l.name);
    return total + (ing ? cost(l.qty * factor, l.type, ing.price) : 0);
  }, 0);
}

// Compare une recette au stock actuel
export function availability(recipe, ings, factor = 1) {
  const missing = [];
  let ok = 0;
  for (const l of recipe.ingredients) {
    const ing = findIng(ings, l.name);
    const have = ing ? ing.qty : 0;
    const need = l.qty * factor;
    if (have + 1e-9 >= need) ok += 1;
    else missing.push({ ...l, qty: need - have });
  }
  return { missing, ok, total: recipe.ingredients.length };
}
