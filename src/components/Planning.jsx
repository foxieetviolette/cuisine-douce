import { useState } from 'react';
import { ChefHat, Moon, Plus, RotateCcw, Sun, Trash2, Users, UtensilsCrossed } from 'lucide-react';
import { useStore } from '../store';
import { Badge, Btn, Field, Modal, Segmented, Stepper, WeekNav, inputCls } from './UI';
import { DAYS, addDays, fmtShort, iso } from '../lib/dates';
import { findIng } from '../lib/recipes';
import { norm } from '../lib/format';

const SLOTS = [
  ['midi', 'Midi', Sun],
  ['soir', 'Soir', Moon],
];

function SlotModal({ weekStart, slotKey, meal, onClose }) {
  const { state, update } = useStore();
  const [mode, setMode] = useState(meal && !meal.recipeId && meal.text ? 'free' : 'recipe');
  const [recipeId, setRecipeId] = useState(meal?.recipeId || null);
  const [text, setText] = useState(meal?.text || '');
  const [servings, setServings] = useState(meal?.servings || 2);
  const [query, setQuery] = useState('');

  const [dayIdx, slot] = slotKey.split('-');
  const recipes = state.recipes
    .filter((r) => norm(r.title).includes(norm(query)))
    .sort((a, b) => a.title.localeCompare(b.title, 'fr'));

  const pick = (r) => {
    setRecipeId(r.id);
    setServings(r.servings);
  };

  const canSave = mode === 'recipe' ? Boolean(recipeId) : text.trim().length > 0;

  const save = () => {
    update((s) => {
      s.plan[weekStart] = s.plan[weekStart] || {};
      s.plan[weekStart][slotKey] = {
        recipeId: mode === 'recipe' ? recipeId : null,
        text: mode === 'free' ? text.trim() : '',
        servings,
        cooked: false,
        deducted: {},
      };
    });
    onClose();
  };

  const remove = () => {
    update((s) => {
      if (s.plan[weekStart]) delete s.plan[weekStart][slotKey];
    });
    onClose();
  };

  return (
    <Modal
      title={`${DAYS[dayIdx]} ${slot === 'midi' ? 'midi' : 'soir'}`}
      onClose={onClose}
      footer={
        <>
          {meal && (
            <Btn variant="danger" onClick={remove} aria-label="Retirer ce repas">
              <Trash2 size={18} />
            </Btn>
          )}
          <Btn className="flex-1" onClick={save} disabled={!canSave}>
            Enregistrer
          </Btn>
        </>
      }
    >
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          ['recipe', 'Une recette'],
          ['free', 'Repas libre'],
        ]}
      />

      {mode === 'recipe' ? (
        <>
          {state.recipes.length === 0 ? (
            <p className="text-sm text-ink-soft bg-peach-100 rounded-2xl p-4">
              Ton carnet est vide. Va dans l’onglet <b>Recettes</b> pour créer une recette ou
              ajouter des idées halal de la banque.
            </p>
          ) : (
            <>
              <input
                className={inputCls}
                placeholder="Chercher une recette"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <ul className="space-y-2 max-h-56 overflow-y-auto">
                {recipes.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => pick(r)}
                      className={`w-full text-left rounded-2xl px-4 py-3 border transition ${
                        recipeId === r.id
                          ? 'bg-blush-100 border-framboise'
                          : 'bg-white border-blush-100'
                      }`}
                    >
                      <span className="block font-extrabold">{r.title}</span>
                      <span className="text-xs text-ink-soft">
                        {r.servings} parts · {r.time} min
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <Field label="Qu'est-ce qu'on mange ?">
          <input
            className={inputCls}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="ex : Restaurant, restes, sandwich…"
          />
        </Field>
      )}

      <div className="flex items-center justify-between">
        <span className="font-bold text-ink-soft flex items-center gap-2">
          <Users size={18} /> Nombre de parts
        </span>
        <Stepper value={servings} min={1} onChange={setServings} />
      </div>
    </Modal>
  );
}

export default function Planning({ weekStart, setWeekStart }) {
  const { state, update } = useStore();
  const [modal, setModal] = useState(null); // { key, meal }
  const week = state.plan[weekStart] || {};
  const today = iso(new Date());

  const setServings = (key, servings) =>
    update((s) => {
      if (s.plan[weekStart]?.[key]) s.plan[weekStart][key].servings = servings;
    });

  // Cuisiner : retire du stock les ingrédients de la recette (proportionnellement aux parts)
  const cook = (key) =>
    update((s) => {
      const meal = s.plan[weekStart]?.[key];
      const recipe = meal && s.recipes.find((r) => r.id === meal.recipeId);
      if (!meal || !recipe) return;
      const factor = meal.servings / recipe.servings;
      const deducted = {};
      for (const l of recipe.ingredients) {
        const ing = findIng(s.ingredients, l.name);
        if (!ing) continue;
        const take = Math.min(ing.qty, l.qty * factor);
        ing.qty -= take;
        deducted[ing.id] = (deducted[ing.id] || 0) + take;
      }
      meal.cooked = true;
      meal.deducted = deducted;
    });

  // Annuler : remet dans le stock ce qui avait été retiré
  const uncook = (key) =>
    update((s) => {
      const meal = s.plan[weekStart]?.[key];
      if (!meal) return;
      for (const [id, amount] of Object.entries(meal.deducted || {})) {
        const ing = s.ingredients.find((i) => i.id === id);
        if (ing) ing.qty += amount;
      }
      meal.cooked = false;
      meal.deducted = {};
    });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Planning</h1>
      <WeekNav weekStart={weekStart} setWeekStart={setWeekStart} />

      <div className="space-y-3">
        {DAYS.map((dayName, d) => {
          const date = addDays(weekStart, d);
          const isToday = date === today;
          return (
            <section
              key={dayName}
              className={`rounded-3xl p-4 shadow-card ${
                isToday ? 'bg-peach-100 ring-2 ring-peach-300' : 'bg-white'
              }`}
            >
              <header className="flex items-baseline justify-between mb-3">
                <h2 className="font-extrabold text-lg">{dayName}</h2>
                <span className="text-sm text-ink-soft font-semibold">
                  {fmtShort(date)}
                  {isToday && ' · aujourd’hui'}
                </span>
              </header>

              <div className="space-y-2.5">
                {SLOTS.map(([slot, label, Icon]) => {
                  const key = `${d}-${slot}`;
                  const meal = week[key];
                  const recipe = meal?.recipeId && state.recipes.find((r) => r.id === meal.recipeId);

                  if (!meal) {
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setModal({ key, meal: null })}
                        className="w-full flex items-center gap-3 rounded-2xl border-2 border-dashed border-blush-200 px-4 py-3 text-ink-soft active:bg-blush-50"
                      >
                        <Icon size={18} />
                        <span className="font-bold">{label}</span>
                        <Plus size={16} className="ml-auto text-framboise" />
                      </button>
                    );
                  }

                  const title = meal.recipeId
                    ? recipe
                      ? recipe.title
                      : 'Recette supprimée'
                    : meal.text;

                  return (
                    <div
                      key={slot}
                      className={`rounded-2xl p-3 border ${
                        meal.cooked ? 'bg-emerald-50 border-emerald-200' : 'bg-cream border-blush-100'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={meal.cooked}
                        onClick={() => setModal({ key, meal })}
                        className="w-full text-left flex items-start gap-3"
                      >
                        <span className="mt-0.5 text-framboise">
                          <Icon size={18} />
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs font-bold text-ink-soft">{label}</span>
                          <span className="block font-extrabold leading-snug">{title}</span>
                        </span>
                        {meal.cooked ? (
                          <Badge tone="green">Cuisiné ✓</Badge>
                        ) : meal.recipeId ? null : (
                          <Badge tone="gray">
                            <UtensilsCrossed size={12} /> libre
                          </Badge>
                        )}
                      </button>

                      <div className="flex items-center justify-between gap-2 mt-3">
                        {meal.cooked ? (
                          <Btn
                            variant="ghost"
                            className="!py-2 !px-3 text-sm"
                            onClick={() => uncook(key)}
                          >
                            <RotateCcw size={16} /> Annuler
                          </Btn>
                        ) : (
                          <>
                            <Stepper
                              value={meal.servings}
                              min={1}
                              onChange={(v) => setServings(key, v)}
                              format={(v) => `${v} part${v > 1 ? 's' : ''}`}
                            />
                            {recipe && (
                              <Btn
                                variant="terracotta"
                                className="!py-2.5 !px-4 text-sm"
                                onClick={() => cook(key)}
                              >
                                <ChefHat size={16} /> Valider
                              </Btn>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {modal && (
        <SlotModal
          weekStart={weekStart}
          slotKey={modal.key}
          meal={modal.meal}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
