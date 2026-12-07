// Unités, conversions, formatage et petits utilitaires

export const UNITS = {
  g: { type: 'mass', f: 1 },
  kg: { type: 'mass', f: 1000 },
  ml: { type: 'volume', f: 1 },
  L: { type: 'volume', f: 1000 },
  pièce: { type: 'piece', f: 1 },
};
export const UNIT_LIST = Object.keys(UNITS);

// Toutes les quantités sont stockées en unité de base : g, ml ou pièce
export const toBase = (q, unit) => q * UNITS[unit].f;
export const baseUnit = (type) => ({ mass: 'g', volume: 'ml', piece: 'pièce' }[type]);
export const priceLabel = (type) => ({ mass: '€/kg', volume: '€/L', piece: '€/pièce' }[type]);
export const stepFor = (type) => (type === 'piece' ? 1 : 100);

export const num = (v) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export const trim = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

export function fmtQty(q, type) {
  q = Math.round(q * 100) / 100;
  if (type === 'mass') return q >= 1000 ? `${trim(q / 1000)} kg` : `${trim(q)} g`;
  if (type === 'volume') return q >= 1000 ? `${trim(q / 1000)} L` : `${trim(q)} ml`;
  return `${trim(q)} ${q > 1 ? 'pièces' : 'pièce'}`;
}

// Pour pré-remplir un formulaire : 1500 g -> { q: 1.5, u: 'kg' }
export function toDisplay(qty, type) {
  if (type === 'mass' && qty >= 1000) return { q: qty / 1000, u: 'kg' };
  if (type === 'volume' && qty >= 1000) return { q: qty / 1000, u: 'L' };
  return { q: qty, u: baseUnit(type) };
}

// Prix : €/kg, €/L ou €/pièce  ->  coût d'une quantité exprimée en g / ml / pièce
export const cost = (qty, type, price) => (type === 'piece' ? qty * price : (qty / 1000) * price);

export const eur = (n) =>
  (n || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();

export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ── Contrôle Halal ──────────────────────────────────────────
// Renvoie le mot problématique trouvé (ou null).
const HARAM_RE =
  /\b(porc|lard|lardons?|saindoux|jambon|bacon|gelatine|alcool|vin|biere|rhum|whisky|vodka|cognac|kirsch|porto|champagne|saucisson|chorizo|pancetta|mortadelle|prosciutto|calvados|cidre|marsala|mirin|sake|liqueur|amaretto|armagnac|pastis)\b/;

export function haramWord(text) {
  const n = norm(text);
  if (/halal|agar|pectine/.test(n)) return null; // ex : « gélatine de bœuf halal »
  const m = n.match(HARAM_RE);
  return m ? m[1] : null;
}
