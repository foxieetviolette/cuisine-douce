export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export const iso = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(
    x.getDate()
  ).padStart(2, '0')}`;
};

export const mondayOf = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return iso(x);
};

export const addDays = (s, n) => {
  const x = new Date(`${s}T12:00:00`);
  x.setDate(x.getDate() + n);
  return iso(x);
};

export const fmtShort = (s) =>
  new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export const weekLabel = (monday) => `${fmtShort(monday)} – ${fmtShort(addDays(monday, 6))}`;
