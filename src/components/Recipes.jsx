import { useState } from 'react';
import {
  BookOpen,
  Check,
  ChefHat,
  Clock,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { Badge, Btn, Card, Empty, Fab, Field, Modal, Segmented, Stepper, inputCls } from './UI';
import { BANK_RECIPES, seedPriceByName } from '../data/seed';
import { availability, findIng, recipeCost } from '../lib/recipes';
import {
  UNITS,
  UNIT_LIST,
  baseUnit,
  cost,
  eur,
  fmtQty,
  haramWord,
  num,
  toBase,
  toDisplay,
  uid,
} from '../lib/format';

// ── Formulaire de recette ───────────────────────────────────
function RecipeForm({ recipe, onClose }) {
  const { state, update } = useStore();
  const [title, setTitle] = useState(recipe?.title || '');
  const [servings, setServings] = useState(recipe?.servings || 4);
  const [time, setTime] = useState(recipe ? String(recipe.time) : '');
  const [steps, setSteps] = useState(recipe ? recipe.steps.join('\n') : '');
  const [error, setError] = useState('');
  const [lines, setLines] = useState(
    recipe
      ? recipe.ingredients.map((l) => {
          const d = toDisplay(l.qty, l.type);
          return { name: l.name, qty: String(Math.round(d.q * 100) / 100), unit: d.u };
        })
      : [{ name: '', qty: '', unit: 'g' }]
  );

  const setLine = (idx, patch) =>
    setLines((ls) =>
      ls.map((l, i) => {
        if (i !== idx) return l;
        const next = { ...l, ...patch };
        // Si l'ingrédient existe déjà, on impose une unité compatible avec sa fiche
        if (patch.name !== undefined) {
          const ing = findIng(state.ingredients, patch.name);
          if (ing && UNITS[next.unit].type !== ing.type) next.unit = baseUnit(ing.type);
        }
        return next;
      })
    );

  const parsed = lines
    .filter((l) => l.name.trim() && num(l.qty) > 0)
    .map((l) => {
      const ing = findIng(state.ingredients, l.name);
      const type = ing ? ing.type : UNITS[l.unit].type;
      return { name: ing ? ing.name : l.name.trim(), qty: toBase(num(l.qty), l.unit), type };
    });

  const estimated = recipeCost({ ingredients: parsed }, state.ingredients);

  const save = () => {
    if (!title.trim()) return setError('Donne un titre à ta recette.');
    if (parsed.length === 0) return setError('Ajoute au moins un ingrédient avec une quantité.');
    const bad = [title, ...parsed.map((l) => l.name), steps]
      .map((t) => haramWord(t))
      .find(Boolean);
    if (bad) return setError(`Cette recette contient « ${bad} » : elle n’est pas halal.`);

    const data = {
      title: title.trim(),
      servings,
      time: num(time),
      steps: steps.split('\n').map((s) => s.trim()).filter(Boolean),
      ingredients: parsed,
    };
    update((s) => {
      // crée les ingrédients inconnus dans la base (stock 0, prix à renseigner)
      for (const l of parsed) {
        if (!findIng(s.ingredients, l.name)) {
          s.ingredients.push({
            id: uid(),
            name: l.name,
            category: 'Placard',
            qty: 0,
            type: l.type,
            price: seedPriceByName[l.name]?.price || 0,
          });
        }
      }
      if (recipe) {
        const r = s.recipes.find((x) => x.id === recipe.id);
        if (r) Object.assign(r, data);
      } else {
        s.recipes.push({ id: uid(), ...data });
      }
    });
    onClose();
  };

  return (
    <Modal
      title={recipe ? 'Modifier la recette' : 'Nouvelle recette'}
      onClose={onClose}
      footer={
        <Btn className="flex-1" onClick={save}>
          Enregistrer la recette
        </Btn>
      }
    >
      <Field label="Titre">
        <input
          className={inputCls}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ex : Gratin de courgettes"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3 items-end">
        <Field label="Portions">
          <div className="pt-1">
            <Stepper value={servings} min={1} onChange={setServings} />
          </div>
        </Field>
        <Field label="Préparation (min)">
          <input
            className={inputCls}
            inputMode="numeric"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            placeholder="30"
          />
        </Field>
      </div>

      <div>
        <span className="block text-sm font-bold text-ink-soft mb-1.5 ml-1">Ingrédients</span>
        <datalist id="ingredient-names">
          {state.ingredients.map((i) => (
            <option key={i.id} value={i.name} />
          ))}
        </datalist>
        <div className="space-y-2">
          {lines.map((l, idx) => {
            const ing = findIng(state.ingredients, l.name);
            const units = ing
              ? UNIT_LIST.filter((u) => UNITS[u].type === ing.type)
              : UNIT_LIST;
            return (
              <div key={idx} className="bg-white rounded-2xl p-2.5 shadow-card space-y-2">
                <div className="flex gap-2">
                  <input
                    list="ingredient-names"
                    className={inputCls}
                    placeholder="Ingrédient"
                    value={l.name}
                    onChange={(e) => setLine(idx, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label="Retirer"
                    onClick={() => setLines((ls) => ls.filter((_, i) => i !== idx))}
                    className="shrink-0 h-12 w-12 rounded-2xl bg-blush-100 text-framboise flex items-center justify-center"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    inputMode="decimal"
                    placeholder="Quantité"
                    value={l.qty}
                    onChange={(e) => setLine(idx, { qty: e.target.value })}
                  />
                  <select
                    className={`${inputCls} !w-28`}
                    value={l.unit}
                    onChange={(e) => setLine(idx, { unit: e.target.value })}
                  >
                    {units.map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </div>
                {l.name.trim() && !ing && (
                  <p className="text-xs text-terracotta ml-1">
                    Nouvel ingrédient : il sera ajouté à ta base (pense à renseigner son prix).
                  </p>
                )}
              </div>
            );
          })}
        </div>
        <Btn
          variant="soft"
          className="mt-2 w-full"
          onClick={() => setLines((ls) => [...ls, { name: '', qty: '', unit: 'g' }])}
        >
          <Plus size={18} /> Ajouter un ingrédient
        </Btn>
      </div>

      <div className="rounded-2xl bg-peach-100 px-4 py-3 flex items-center justify-between">
        <span className="font-bold text-terracotta-dark">Prix estimé</span>
        <span className="font-extrabold text-terracotta-dark">
          {eur(estimated)}{' '}
          <span className="text-xs font-bold">({eur(estimated / servings)} / part)</span>
        </span>
      </div>

      <Field label="Étapes" hint="Une étape par ligne.">
        <textarea
          className={`${inputCls} min-h-[8rem]`}
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          placeholder={'Couper les légumes\nFaire revenir…'}
        />
      </Field>

      {error && (
        <p className="rounded-2xl bg-peach-100 text-terracotta-dark font-bold text-sm px-4 py-3">
          {error}
        </p>
      )}
    </Modal>
  );
}

// ── Fiche recette ───────────────────────────────────────────
function RecipeDetail({ recipe, isBank, onClose, onEdit, onAdd }) {
  const { state, update } = useStore();
  const av = availability(recipe, state.ingredients);
  const total = recipeCost(recipe, state.ingredients) || recipeCostSeed(recipe);
  const missingNames = new Set(av.missing.map((m) => m.name));

  const remove = () => {
    if (!window.confirm(`Supprimer « ${recipe.title} » ?`)) return;
    update((s) => {
      s.recipes = s.recipes.filter((r) => r.id !== recipe.id);
    });
    onClose();
  };

  return (
    <Modal
      title={recipe.title}
      onClose={onClose}
      footer={
        isBank ? (
          <Btn className="flex-1" onClick={onAdd}>
            <Plus size={18} /> Ajouter à mon carnet
          </Btn>
        ) : (
          <>
            <Btn variant="danger" onClick={remove} aria-label="Supprimer">
              <Trash2 size={18} />
            </Btn>
            <Btn className="flex-1" variant="soft" onClick={onEdit}>
              <Pencil size={18} /> Modifier
            </Btn>
          </>
        )
      }
    >
      <div className="flex flex-wrap gap-2">
        <Badge tone="green">
          <ShieldCheck size={13} /> Halal
        </Badge>
        <Badge tone="rose">
          <Users size={13} /> {recipe.servings} parts
        </Badge>
        {recipe.time > 0 && (
          <Badge tone="peach">
            <Clock size={13} /> {recipe.time} min
          </Badge>
        )}
        <Badge tone="gray">
          ≈ {eur(total)} · {eur(total / recipe.servings)}/part
        </Badge>
      </div>

      <div>
        <h3 className="font-extrabold mb-2">Ingrédients</h3>
        <ul className="bg-white rounded-3xl shadow-card divide-y divide-blush-100">
          {recipe.ingredients.map((l, i) => {
            const miss = missingNames.has(l.name);
            return (
              <li key={i} className="flex items-center justify-between px-4 py-2.5 gap-3">
                <span className="flex items-center gap-2 min-w-0">
                  {miss ? (
                    <X size={16} className="text-terracotta shrink-0" />
                  ) : (
                    <Check size={16} className="text-emerald-600 shrink-0" />
                  )}
                  <span className={`truncate ${miss ? 'text-ink-soft' : 'font-semibold'}`}>
                    {l.name}
                  </span>
                </span>
                <span className="text-sm font-bold text-ink-soft shrink-0">
                  {fmtQty(l.qty, l.type)}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-ink-soft mt-2 ml-1">
          ✓ = en stock · ✗ = à acheter pour {recipe.servings} parts
        </p>
      </div>

      {recipe.steps.length > 0 && (
        <div>
          <h3 className="font-extrabold mb-2">Préparation</h3>
          <ol className="space-y-2">
            {recipe.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="h-7 w-7 shrink-0 rounded-full bg-framboise text-white text-sm font-extrabold flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Modal>
  );
}

// Estimation avec les prix de départ quand l'ingrédient n'est plus dans la base
function recipeCostSeed(recipe) {
  return recipe.ingredients.reduce(
    (t, l) => t + cost(l.qty, l.type, seedPriceByName[l.name]?.price || 0),
    0
  );
}

// ── Écran Recettes ──────────────────────────────────────────
export default function Recipes() {
  const { state, update } = useStore();
  const [tab, setTab] = useState('carnet');
  const [detail, setDetail] = useState(null); // { recipe, isBank }
  const [form, setForm] = useState(null); // null | 'new' | recipe

  const addFromBank = (bank) => {
    update((s) => {
      if (s.recipes.some((r) => r.sourceId === bank.id)) return;
      for (const l of bank.ingredients) {
        if (!findIng(s.ingredients, l.name)) {
          const seed = seedPriceByName[l.name];
          s.ingredients.push({
            id: uid(),
            name: l.name,
            category: seed?.category || 'Placard',
            qty: 0,
            type: l.type,
            price: seed?.price || 0,
          });
        }
      }
      s.recipes.push({ ...structuredClone(bank), id: uid(), sourceId: bank.id });
    });
    setDetail(null);
    setTab('carnet');
  };

  // Idées : recettes du carnet + banque halal pas encore ajoutée, classées par « il manque peu »
  const anyStock = state.ingredients.some((i) => i.qty > 0);
  const pool = [
    ...state.recipes.map((r) => ({ recipe: r, isBank: false })),
    ...BANK_RECIPES.filter((b) => !state.recipes.some((r) => r.sourceId === b.id)).map((b) => ({
      recipe: b,
      isBank: true,
    })),
  ]
    .map((x) => ({ ...x, av: availability(x.recipe, state.ingredients) }))
    .filter((x) => !anyStock || x.av.ok > 0)
    .sort((a, b) => a.av.missing.length - b.av.missing.length || b.av.ok - a.av.ok);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Recettes</h1>

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          ['carnet', 'Mon carnet'],
          ['idees', 'Idées'],
        ]}
      />

      {tab === 'carnet' && (
        <>
          <button
            type="button"
            onClick={() => setTab('idees')}
            className="w-full flex items-center gap-3 rounded-3xl bg-gradient-to-r from-peach-200 to-blush-200 p-4 shadow-card text-left active:scale-[0.99] transition"
          >
            <span className="h-12 w-12 rounded-2xl bg-white/70 text-framboise flex items-center justify-center">
              <Sparkles size={24} />
            </span>
            <span>
              <span className="block font-extrabold text-ink">Que cuisiner avec mes restes ?</span>
              <span className="block text-sm text-ink-soft">
                Des idées halal selon ton frigo et ton placard
              </span>
            </span>
          </button>

          {state.recipes.length === 0 ? (
            <Empty icon={BookOpen} title="Ton carnet est vide">
              Crée ta première recette avec le bouton +, ou pioche dans les idées halal.
            </Empty>
          ) : (
            <ul className="space-y-2.5">
              {[...state.recipes]
                .sort((a, b) => a.title.localeCompare(b.title, 'fr'))
                .map((r) => {
                  const total = recipeCost(r, state.ingredients);
                  return (
                    <li key={r.id}>
                      <Card onClick={() => setDetail({ recipe: r, isBank: false })}>
                        <div className="flex items-center gap-3">
                          <span className="h-12 w-12 shrink-0 rounded-2xl bg-peach-100 text-terracotta flex items-center justify-center">
                            <ChefHat size={22} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-extrabold truncate">{r.title}</span>
                            <span className="block text-xs text-ink-soft">
                              {r.servings} parts{r.time > 0 && ` · ${r.time} min`} · ≈{' '}
                              {eur(total)}
                            </span>
                          </span>
                        </div>
                      </Card>
                    </li>
                  );
                })}
            </ul>
          )}
          <Fab onClick={() => setForm('new')} label="Nouvelle recette" />
        </>
      )}

      {tab === 'idees' && (
        <>
          <p className="text-sm text-ink-soft px-1">
            {anyStock
              ? 'Classées de « il ne manque presque rien » à « il manque plus ». Toutes sont halal.'
              : 'Ton stock est vide : mets à jour ton frigo pour des suggestions sur mesure. En attendant, voici la banque de recettes halal.'}
          </p>
          <ul className="space-y-2.5">
            {pool.map(({ recipe, isBank, av }) => (
              <li key={recipe.id}>
                <Card onClick={() => setDetail({ recipe, isBank })}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-extrabold leading-snug">{recipe.title}</span>
                    {isBank ? (
                      <Badge tone="peach">Banque</Badge>
                    ) : (
                      <Badge tone="rose">Mon carnet</Badge>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {av.missing.length === 0 ? (
                      <Badge tone="green">
                        <Check size={13} /> Tout est là !
                      </Badge>
                    ) : (
                      <Badge tone={av.missing.length <= 2 ? 'peach' : 'gray'}>
                        Il manque {av.missing.length}
                      </Badge>
                    )}
                    <span className="text-xs text-ink-soft">
                      {recipe.time} min · {recipe.servings} parts
                    </span>
                  </div>
                  {av.missing.length > 0 && (
                    <p className="text-xs text-ink-soft mt-2">
                      À prévoir : {av.missing.map((m) => m.name).join(', ')}
                    </p>
                  )}
                </Card>
              </li>
            ))}
          </ul>
          {pool.length === 0 && (
            <Empty icon={Sparkles} title="Pas d'idée pour l'instant">
              Ajoute quelques ingrédients dans ton frigo.
            </Empty>
          )}
        </>
      )}

      {detail && !form && (
        <RecipeDetail
          recipe={detail.recipe}
          isBank={detail.isBank}
          onClose={() => setDetail(null)}
          onAdd={() => addFromBank(detail.recipe)}
          onEdit={() => setForm(detail.recipe)}
        />
      )}
      {form && (
        <RecipeForm
          recipe={form === 'new' ? null : form}
          onClose={() => {
            setForm(null);
            setDetail(null);
          }}
        />
      )}
    </div>
  );
}
