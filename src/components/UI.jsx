import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import { addDays, mondayOf, weekLabel } from '../lib/dates';

export const inputCls =
  'w-full rounded-2xl bg-offwhite border border-blush-200 px-4 py-3 text-ink placeholder:text-ink-soft/60 focus:outline-none focus:ring-2 focus:ring-framboise/30 focus:border-framboise';

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-ink-soft mb-1.5 ml-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-soft mt-1 ml-1">{hint}</span>}
    </label>
  );
}

const VARIANTS = {
  primary: 'bg-framboise text-white shadow-soft active:bg-framboise-dark',
  terracotta: 'bg-terracotta text-white shadow-soft active:bg-terracotta-dark',
  soft: 'bg-blush-100 text-framboise active:bg-blush-200',
  peach: 'bg-peach-200 text-terracotta-dark active:bg-peach-300',
  danger: 'bg-white text-terracotta border border-terracotta/40 active:bg-peach-100',
  ghost: 'bg-transparent text-ink-soft active:bg-blush-100',
};

export function Btn({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-extrabold transition disabled:opacity-40 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', children, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`block w-full text-left bg-white rounded-3xl p-4 shadow-card ${
        onClick ? 'active:scale-[0.99] transition' : ''
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

export function Badge({ tone = 'rose', children }) {
  const tones = {
    rose: 'bg-blush-100 text-framboise',
    peach: 'bg-peach-100 text-terracotta-dark',
    green: 'bg-emerald-50 text-emerald-700',
    gray: 'bg-stone-100 text-ink-soft',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Modal({ title, onClose, children, footer }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} />
      <div className="relative bg-cream w-full sm:max-w-md max-h-[92dvh] rounded-t-[2rem] sm:rounded-[2rem] flex flex-col shadow-soft">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
          <h2 className="font-extrabold text-lg text-ink leading-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-full bg-blush-100 text-framboise shrink-0"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-5 pb-4 overflow-y-auto flex-1 space-y-4">{children}</div>
        {footer && (
          <div className="px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-blush-100 flex gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, step = 1, format }) {
  return (
    <div className="inline-flex items-center gap-1 bg-blush-50 rounded-full p-1">
      <button
        type="button"
        aria-label="Moins"
        onClick={() => onChange(Math.max(min, Math.round((value - step) * 100) / 100))}
        className="h-9 w-9 rounded-full bg-white text-framboise shadow-card flex items-center justify-center active:bg-blush-100"
      >
        <Minus size={16} />
      </button>
      <span className="min-w-[3.5rem] text-center font-extrabold text-ink text-sm px-1">
        {format ? format(value) : value}
      </span>
      <button
        type="button"
        aria-label="Plus"
        onClick={() => onChange(Math.round((value + step) * 100) / 100)}
        className="h-9 w-9 rounded-full bg-framboise text-white shadow-card flex items-center justify-center active:bg-framboise-dark"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex bg-blush-100 rounded-full p-1">
      {options.map(([val, label]) => (
        <button
          key={val}
          type="button"
          onClick={() => onChange(val)}
          className={`flex-1 rounded-full py-2 text-sm font-extrabold transition ${
            value === val ? 'bg-white text-framboise shadow-card' : 'text-ink-soft'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function WeekNav({ weekStart, setWeekStart }) {
  const isCurrent = weekStart === mondayOf();
  return (
    <div className="flex items-center justify-between bg-white rounded-full shadow-card p-1.5">
      <button
        type="button"
        aria-label="Semaine précédente"
        onClick={() => setWeekStart(addDays(weekStart, -7))}
        className="h-10 w-10 rounded-full bg-blush-100 text-framboise flex items-center justify-center"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        type="button"
        onClick={() => setWeekStart(mondayOf())}
        className="text-center leading-tight"
      >
        <span className="block font-extrabold text-ink">{weekLabel(weekStart)}</span>
        <span className="block text-xs text-ink-soft">
          {isCurrent ? 'Cette semaine' : 'Revenir à cette semaine'}
        </span>
      </button>
      <button
        type="button"
        aria-label="Semaine suivante"
        onClick={() => setWeekStart(addDays(weekStart, 7))}
        className="h-10 w-10 rounded-full bg-blush-100 text-framboise flex items-center justify-center"
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="text-center py-10 px-6">
      <div className="mx-auto h-16 w-16 rounded-full bg-peach-100 text-terracotta flex items-center justify-center mb-3">
        <Icon size={28} />
      </div>
      <p className="font-extrabold text-ink">{title}</p>
      {children && <p className="text-sm text-ink-soft mt-1">{children}</p>}
    </div>
  );
}

export function Fab({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="fixed right-5 bottom-24 z-30 h-14 w-14 rounded-full bg-framboise text-white shadow-soft flex items-center justify-center active:bg-framboise-dark"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <Plus size={26} />
    </button>
  );
}
