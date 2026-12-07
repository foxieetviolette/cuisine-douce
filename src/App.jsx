import { useState } from 'react';
import { BookOpen, CalendarDays, Cloud, CloudOff, Refrigerator, RefreshCw, ShoppingCart } from 'lucide-react';
import { useStore } from './store';
import { mondayOf } from './lib/dates';
import Planning from './components/Planning';
import Stock from './components/Stock';
import Recipes from './components/Recipes';
import Shopping from './components/Shopping';

const TABS = [
  ['planning', 'Planning', CalendarDays],
  ['stock', 'Frigo & Placard', Refrigerator],
  ['recettes', 'Recettes', BookOpen],
  ['courses', 'Courses', ShoppingCart],
];

const STATUS = {
  local: { icon: CloudOff, label: 'Mode local', cls: 'bg-stone-100 text-ink-soft' },
  connexion: { icon: RefreshCw, label: 'Connexion…', cls: 'bg-peach-100 text-terracotta-dark' },
  sync: { icon: Cloud, label: 'Synchronisé', cls: 'bg-emerald-50 text-emerald-700' },
  erreur: { icon: CloudOff, label: 'Hors-ligne', cls: 'bg-peach-100 text-terracotta-dark' },
};

export default function App() {
  const [tab, setTab] = useState('planning');
  const [weekStart, setWeekStart] = useState(mondayOf());
  const { status } = useStore();
  const st = STATUS[status];
  const StIcon = st.icon;

  return (
    <div className="mx-auto max-w-md min-h-dvh flex flex-col">
      <header className="sticky top-0 z-20 bg-cream/90 backdrop-blur px-4 pt-safe pb-2 flex items-center justify-between">
        <span className="font-extrabold text-framboise tracking-tight">Ma Cuisine Douce 🍓</span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${st.cls}`}
          title={
            status === 'local'
              ? 'Données enregistrées sur ce téléphone uniquement. Configure Firebase pour la sauvegarde cloud.'
              : undefined
          }
        >
          <StIcon size={13} className={status === 'connexion' ? 'animate-spin' : ''} />
          {st.label}
        </span>
      </header>

      <main className="flex-1 px-4 pt-2 pb-32">
        {tab === 'planning' && <Planning weekStart={weekStart} setWeekStart={setWeekStart} />}
        {tab === 'stock' && <Stock />}
        {tab === 'recettes' && <Recipes />}
        {tab === 'courses' && <Shopping weekStart={weekStart} setWeekStart={setWeekStart} />}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40">
        <div className="mx-auto max-w-md bg-white/95 backdrop-blur rounded-t-[2rem] shadow-[0_-8px_24px_-8px_rgba(194,37,92,0.18)] px-3 pt-2 pb-safe">
          <ul className="grid grid-cols-4">
            {TABS.map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      setTab(id);
                      window.scrollTo({ top: 0 });
                    }}
                    aria-current={active ? 'page' : undefined}
                    className="w-full flex flex-col items-center gap-1 py-1.5"
                  >
                    <span
                      className={`h-9 w-14 rounded-full flex items-center justify-center transition ${
                        active ? 'bg-framboise text-white shadow-soft' : 'text-ink-soft'
                      }`}
                    >
                      <Icon size={20} />
                    </span>
                    <span
                      className={`text-[11px] font-extrabold leading-none ${
                        active ? 'text-framboise' : 'text-ink-soft'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </div>
  );
}
