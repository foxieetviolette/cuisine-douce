import { useState } from 'react';
import { Flame, Minus, Plus, Refrigerator, Search, Snowflake, Trash2, Wheat } from 'lucide-react';
import { useStore } from '../store';
import { Btn, Empty, Fab, Field, Modal, inputCls } from './UI';
import {
  UNITS,
  UNIT_LIST,
  eur,
  fmtQty,
  norm,
  num,
  priceLabel,
  stepFor,
  toBase,
  toDisplay,
  uid,
} from '../lib/format';

export const CATS = [
  ['Frigo', Refrigerator],
  ['Placard', Wheat],
  ['Congélateur', Snowflake],
  ['Épices', Flame],
];
const CAT_ICON = Object.fromEntries(CATS);

function IngredientForm({ ingredient, onClose }) {
  const { update } = useStore();
  const initial = ingredient ? toDisplay(ingredient.qty, ingredient.type) : { q: '', u: 'g' };
  const [name, setName] = useState(ingredient?.name || '');
  const [category, setCategory] = useState(ingredient?.category || 'Frigo');
  const [qty, setQty] = useState(ingredient ? String(Math.round(initial.q * 100) / 100) : '');
  const [unit, setUnit] = useState(initial.u);
  const [price, setPrice] = useState(ingredient ? String(ingredient.price) : '');

  const type = UNITS[unit].type;
  const canSave = name.trim().length > 0;

  const save = () => {
    const data = {
      name: name.trim(),
      category,
      type,
      qty: toBase(num(qty), unit),
      price: num(price),
    };
    update((s) => {
      if (ingredient) {
        const i = s.ingredients.find((x) => x.id === ingredient.id);
        if (i) Object.assign(i, data);
      } else {
        s.ingredients.push({ id: uid(), ...data });
      }
    });
    onClose();
  };

  const remove = () => {
    if (!window.confirm(`Supprimer « ${ingredient.name} » ?`)) return;
    update((s) => {
      s.ingredients = s.ingredients.filter((x) => x.id !== ingredient.id);
    });
    onClose();
  };

  return (
    <Modal
      title={ingredient ? "Modifier l'ingrédient" : 'Nouvel ingrédient'}
      onClose={onClose}
      footer={
        <>
          {ingredient && (
            <Btn variant="danger" onClick={remove} aria-label="Supprimer">
              <Trash2 size={18} />
            </Btn>
          )}
          <Btn className="flex-1" onClick={save} disabled={!canSave}>
            Enregistrer
          </Btn>
        </>
      }
    >
      <Field label="Nom">
        <input
          className={inputCls}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="ex : Farine"
        />
      </Field>
      <Field label="Où est-il rangé ?">
        <div className="grid grid-cols-2 gap-2">
          {CATS.map(([c, Icon]) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`flex items-center gap-2 rounded-2xl px-3 py-3 font-bold border transition ${
                category === c
                  ? 'bg-framboise text-white border-framboise'
                  : 'bg-offwhite text-ink-soft border-blush-200'
              }`}
            >
              <Icon size={18} /> {c}
            </button>
          ))}
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantité en stock">
          <input
            className={inputCls}
            inputMode="decimal"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="0"
          />
        </Field>
        <Field label="Unité">
          <select className={inputCls} value={unit} onChange={(e) => setUnit(e.target.value)}>
            {UNIT_LIST.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field
        label={`Prix (${priceLabel(type)})`}
        hint={
          type === 'piece'
            ? 'Prix pour une pièce.'
            : `Prix pour 1 ${type === 'mass' ? 'kg' : 'litre'}, même si tu comptes en ${
                type === 'mass' ? 'grammes' : 'millilitres'
              }.`
        }
      >
        <input
          className={inputCls}
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="0,00"
        />
      </Field>
    </Modal>
  );
}

export default function Stock() {
  const { state, update } = useStore();
  const [cat, setCat] = useState('Tous');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | ingredient

  const list = state.ingredients
    .filter((i) => (cat === 'Tous' ? true : i.category === cat))
    .filter((i) => norm(i.name).includes(norm(query)))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

  const adjust = (id, dir) =>
    update((s) => {
      const i = s.ingredients.find((x) => x.id === id);
      if (i) i.qty = Math.max(0, i.qty + dir * stepFor(i.type));
    });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Frigo &amp; Placard</h1>

      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          className={`${inputCls} pl-11`}
          placeholder="Rechercher un ingrédient"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        {['Tous', ...CATS.map(([c]) => c)].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 font-extrabold text-sm transition ${
              cat === c ? 'bg-framboise text-white shadow-soft' : 'bg-white text-ink-soft shadow-card'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty icon={Refrigerator} title="Rien par ici">
          Ajoute un ingrédient avec le bouton +
        </Empty>
      ) : (
        <ul className="space-y-2.5">
          {list.map((i) => {
            const Icon = CAT_ICON[i.category] || Wheat;
            const empty = i.qty <= 0;
            return (
              <li key={i.id} className="bg-white rounded-3xl shadow-card p-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(i)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left"
                >
                  <span
                    className={`h-11 w-11 shrink-0 rounded-2xl flex items-center justify-center ${
                      empty ? 'bg-stone-100 text-stone-400' : 'bg-peach-100 text-terracotta'
                    }`}
                  >
                    <Icon size={20} />
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-extrabold truncate ${empty ? 'text-ink-soft' : ''}`}>
                      {i.name}
                    </span>
                    <span className="block text-xs text-ink-soft">
                      {i.category} · {eur(i.price)} {priceLabel(i.type).slice(1)}
                    </span>
                  </span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Retirer"
                    onClick={() => adjust(i.id, -1)}
                    className="h-9 w-9 rounded-full bg-blush-100 text-framboise flex items-center justify-center active:bg-blush-200"
                  >
                    <Minus size={16} />
                  </button>
                  <span
                    className={`w-16 text-center text-sm font-extrabold ${
                      empty ? 'text-terracotta' : 'text-ink'
                    }`}
                  >
                    {fmtQty(i.qty, i.type)}
                  </span>
                  <button
                    type="button"
                    aria-label="Ajouter"
                    onClick={() => adjust(i.id, 1)}
                    className="h-9 w-9 rounded-full bg-framboise text-white flex items-center justify-center active:bg-framboise-dark"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Fab onClick={() => setEditing('new')} label="Ajouter un ingrédient" />
      {editing && (
        <IngredientForm
          ingredient={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
