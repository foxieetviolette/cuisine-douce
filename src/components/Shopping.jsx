import { useMemo, useState } from 'react';
import { Check, PackagePlus, PartyPopper, ShoppingCart, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { Btn, Empty, Segmented, WeekNav, inputCls } from './UI';
import { computeShopping } from '../lib/shopping';
import { findIng } from '../lib/recipes';
import { eur, fmtQty, num, priceLabel, uid } from '../lib/format';

function Line({ line, checked, onToggle, onPrice }) {
  return (
    <li className="flex items-center gap-3 px-3 py-3">
      <button
        type="button"
        onClick={onToggle}
        aria-label={checked ? 'Décocher' : 'Cocher'}
        className={`h-7 w-7 shrink-0 rounded-full border-2 flex items-center justify-center transition ${
          checked ? 'bg-framboise border-framboise text-white' : 'border-blush-300 bg-white'
        }`}
      >
        {checked && <Check size={16} strokeWidth={3} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`font-extrabold truncate ${checked ? 'line-through text-ink-soft' : ''}`}>
          {line.name}
        </p>
        <div className="flex items-center gap-1.5 text-xs text-ink-soft mt-0.5">
          <span className="font-bold">{fmtQty(line.qty, line.type)}</span>
          <span>·</span>
          <input
            key={`${line.key}-${line.price}`}
            defaultValue={line.price}
            inputMode="decimal"
            aria-label={`Prix ${priceLabel(line.type)}`}
            onBlur={(e) => onPrice(num(e.target.value))}
            className="w-14 rounded-lg bg-blush-50 border border-blush-200 px-1.5 py-0.5 text-center text-ink !text-xs font-bold"
            style={{ fontSize: '13px' }}
          />
          <span>{priceLabel(line.type)}</span>
        </div>
      </div>
      <span className={`font-extrabold shrink-0 ${checked ? 'text-ink-soft' : 'text-framboise'}`}>
        {eur(line.cost)}
      </span>
    </li>
  );
}

export default function Shopping({ weekStart, setWeekStart }) {
  const { state, update } = useStore();
  const [view, setView] = useState('semaine');
  const [editBudget, setEditBudget] = useState(false);

  const { byMeal, byIngredient } = useMemo(
    () => computeShopping(state, weekStart),
    [state, weekStart]
  );

  const ck = (key) => `${weekStart}|${key}`;
  const isChecked = (key) => Boolean(state.checked[ck(key)]);

  const total = byIngredient.reduce((t, l) => t + l.cost, 0);
  const inCart = byIngredient.filter((l) => isChecked(l.key)).reduce((t, l) => t + l.cost, 0);
  const budget = state.budget || 0;
  const pctEstimate = budget > 0 ? Math.min(100, (total / budget) * 100) : 0;
  const pctCart = budget > 0 ? Math.min(100, (inCart / budget) * 100) : 0;
  const over = budget > 0 && total > budget;
  const remaining = budget - total;

  const toggle = (key) =>
    update((s) => {
      const k = ck(key);
      if (s.checked[k]) delete s.checked[k];
      else s.checked[k] = true;
    });

  // Le prix modifié ici met à jour la base d'ingrédients (prix réel en magasin)
  const setPrice = (line, price) =>
    update((s) => {
      let ing = findIng(s.ingredients, line.name);
      if (!ing) {
        ing = {
          id: uid(),
          name: line.name,
          category: 'Placard',
          qty: 0,
          type: line.type,
          price: 0,
        };
        s.ingredients.push(ing);
      }
      ing.price = price;
    });

  // Une fois les courses faites : range les articles cochés dans le stock
  const checkedCount = byIngredient.filter((l) => isChecked(l.key)).length;
  const putAway = () =>
    update((s) => {
      for (const l of byIngredient) {
        const k = ck(l.key);
        if (!s.checked[k]) continue;
        let ing = findIng(s.ingredients, l.name);
        if (!ing) {
          ing = {
            id: uid(),
            name: l.name,
            category: 'Placard',
            qty: 0,
            type: l.type,
            price: l.price,
          };
          s.ingredients.push(ing);
        }
        ing.qty += l.qty;
        delete s.checked[k];
      }
    });

  const hasMeals = Object.values(state.plan[weekStart] || {}).some((m) => m.recipeId && !m.cooked);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Courses &amp; Budget</h1>
      <WeekNav weekStart={weekStart} setWeekStart={setWeekStart} />

      {/* Budget */}
      <section className="rounded-3xl bg-gradient-to-br from-peach-200 to-blush-200 p-5 shadow-card space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-bold text-ink-soft">Budget estimé</p>
            <p className="text-2xl font-extrabold text-ink">{eur(total)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold text-ink-soft">Dans le panier</p>
            <p className="text-2xl font-extrabold text-framboise">{eur(inCart)}</p>
          </div>
        </div>

        <div>
          <div
            className="relative h-4 rounded-full bg-white/70 overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(pctEstimate)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all ${
                over ? 'bg-terracotta/50' : 'bg-framboise/35'
              }`}
              style={{ width: `${pctEstimate}%` }}
            />
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all ${
                over ? 'bg-terracotta' : 'bg-framboise'
              }`}
              style={{ width: `${pctCart}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-2 text-sm">
            <span className={`font-bold ${over ? 'text-terracotta-dark' : 'text-ink-soft'}`}>
              {budget > 0
                ? over
                  ? `Dépassement de ${eur(-remaining)}`
                  : `Il reste ${eur(remaining)}`
                : 'Définis un budget cible'}
            </span>
            <button
              type="button"
              onClick={() => setEditBudget((v) => !v)}
              className="flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 font-extrabold text-framboise"
            >
              <Wallet size={15} /> Cible : {eur(budget)}
            </button>
          </div>
          {editBudget && (
            <div className="mt-3 flex gap-2">
              <input
                autoFocus
                className={inputCls}
                inputMode="decimal"
                defaultValue={budget}
                aria-label="Budget hebdomadaire cible en euros"
                onBlur={(e) =>
                  update((s) => {
                    s.budget = num(e.target.value);
                  })
                }
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
              <Btn onClick={() => setEditBudget(false)}>OK</Btn>
            </div>
          )}
        </div>
      </section>

      <Segmented
        value={view}
        onChange={setView}
        options={[
          ['semaine', 'Toute la semaine'],
          ['recette', 'Par recette'],
        ]}
      />

      {!hasMeals ? (
        <Empty icon={ShoppingCart} title="Rien à acheter pour l'instant">
          Planifie des repas avec une recette dans l’onglet Planning : la liste se remplit toute
          seule.
        </Empty>
      ) : byIngredient.length === 0 ? (
        <Empty icon={PartyPopper} title="Tout est déjà en stock !">
          Tu as tout ce qu’il faut pour les repas prévus cette semaine.
        </Empty>
      ) : view === 'semaine' ? (
        <ul className="bg-white rounded-3xl shadow-card divide-y divide-blush-100">
          {byIngredient.map((l) => (
            <Line
              key={l.key}
              line={l}
              checked={isChecked(l.key)}
              onToggle={() => toggle(l.key)}
              onPrice={(p) => setPrice(l, p)}
            />
          ))}
        </ul>
      ) : (
        <div className="space-y-3">
          {byMeal
            .filter((m) => m.lines.length > 0)
            .map((m) => (
              <section key={m.key} className="bg-white rounded-3xl shadow-card overflow-hidden">
                <header className="px-4 py-3 bg-blush-50 flex items-center justify-between gap-2">
                  <span className="font-extrabold truncate">{m.title}</span>
                  <span className="text-sm font-bold text-framboise shrink-0">
                    {eur(m.lines.reduce((t, l) => t + l.cost, 0))}
                  </span>
                </header>
                <ul className="divide-y divide-blush-100">
                  {m.lines.map((l) => (
                    <Line
                      key={l.key}
                      line={l}
                      checked={isChecked(l.key)}
                      onToggle={() => toggle(l.key)}
                      onPrice={(p) => setPrice(l, p)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          <p className="text-xs text-ink-soft px-2">
            Les quantités tiennent compte de ton stock, repas après repas : le total est identique à
            la vue « Toute la semaine ».
          </p>
        </div>
      )}

      {checkedCount > 0 && (
        <Btn variant="terracotta" className="w-full" onClick={putAway}>
          <PackagePlus size={18} /> Ranger les {checkedCount} article{checkedCount > 1 ? 's' : ''}{' '}
          coché{checkedCount > 1 ? 's' : ''} dans mon stock
        </Btn>
      )}
    </div>
  );
}
