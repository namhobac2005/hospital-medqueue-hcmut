import type { ReactNode } from 'react'
import { ArrowLeft, ChevronRight, House, IdCard, Phone, QrCode, UserRound, type LucideIcon } from 'lucide-react'
import type { Person } from './data'
import { maskPhone } from './model'
import { cx } from './ui'

/* -------------------------------------------------------------- Header */

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  onHome,
  right,
  center,
}: {
  title: string
  subtitle?: string
  onBack?: () => void
  onHome?: () => void
  right?: ReactNode
  center?: boolean
}) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-2 border-b border-line/70 bg-white/95 px-2 backdrop-blur">
      {onBack ? (
        <button type="button" onClick={onBack} aria-label="Quay lại" className="flex size-12 shrink-0 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50">
          <ArrowLeft size={28} strokeWidth={2.4} aria-hidden="true" />
        </button>
      ) : (
        <span className="w-3" />
      )}
      <div className={cx('min-w-0 flex-1', center && 'text-center')}>
        <h1 className="truncate text-xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="truncate text-sm text-ink-2">{subtitle}</p>}
      </div>
      {right}
      {onHome && (
        <button type="button" onClick={onHome} aria-label="Về trang chủ" className="flex size-12 shrink-0 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50">
          <House size={28} strokeWidth={2.4} fill="currentColor" aria-hidden="true" />
        </button>
      )}
      {!onHome && !right && <span className="w-3" />}
    </header>
  )
}

/* -------------------------------------------------------- Menu groups */

export function GroupTitle({ children }: { children: ReactNode }) {
  return <h2 className="px-1 pt-6 pb-2.5 text-[15px] font-bold text-ink-2">{children}</h2>
}

export function MenuGroup({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-line/70 overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">{children}</div>
}

export function MenuRow({
  icon: Icon,
  label,
  hint,
  onClick,
  right,
  danger,
}: {
  icon: LucideIcon
  label: string
  hint?: string
  onClick?: () => void
  right?: ReactNode
  danger?: boolean
}) {
  const body = (
    <>
      <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-xl', danger ? 'bg-bad-bg text-bad' : 'bg-brand-50 text-brand-700')}>
        <Icon size={22} strokeWidth={2.3} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx('block text-[17px] font-medium', danger ? 'text-bad' : 'text-ink')}>{label}</span>
        {hint && <span className="block text-sm text-ink-2">{hint}</span>}
      </span>
      {right ?? (onClick && <ChevronRight size={22} className="shrink-0 text-ink-2/70" aria-hidden="true" />)}
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className="flex min-h-[68px] w-full items-center gap-3.5 px-4 text-left hover:bg-surface">
      {body}
    </button>
  ) : (
    <div className="flex min-h-[68px] w-full items-center gap-3.5 px-4">{body}</div>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-8 w-14 shrink-0 rounded-full transition-colors', checked ? 'bg-brand-200' : 'bg-line')}
    >
      <span className={cx('absolute top-1 h-6 w-8 rounded-full transition-all', checked ? 'left-5 bg-brand-700' : 'left-1 bg-white shadow')} />
    </button>
  )
}

/* -------------------------------------------------------------- Tabs */

export function PillTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 py-3">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'min-h-11 shrink-0 rounded-full px-5 text-[15px] font-semibold whitespace-nowrap transition',
            value === t.id ? 'bg-brand-700 text-white' : 'bg-surface text-ink-2 hover:bg-brand-50',
          )}
        >
          {t.label}
          {t.count != null && t.count > 0 && <span className="ml-1.5 tabular opacity-80">({t.count})</span>}
        </button>
      ))}
    </div>
  )
}

export function SegmentTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="grid gap-1 rounded-2xl bg-white p-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx('flex min-h-12 flex-col items-center justify-center rounded-xl text-[16px] font-semibold', value === t.id ? 'bg-brand-50 text-brand-700' : 'text-ink-2')}
        >
          {t.label}
          <span className={cx('mt-1 h-1 w-10 rounded-full', value === t.id ? 'bg-brand-700' : 'bg-line/70')} />
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------ People */

export function PersonChips({ people, value, onChange }: { people: Person[]; value: string; onChange: (id: string) => void }) {
  if (people.length < 2) return null
  return (
    <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 pt-3 pb-2" role="radiogroup" aria-label="Chọn hồ sơ">
      {people.map((p) => {
        const active = p.id === value
        return (
          <button key={p.id} type="button" role="radio" aria-checked={active} onClick={() => onChange(p.id)} className="flex w-20 shrink-0 flex-col items-center gap-1">
            <span className={cx('flex size-16 items-center justify-center rounded-full border-[3px] bg-brand-50 text-brand-700', active ? 'border-brand-700' : 'border-transparent')}>
              <UserRound size={30} aria-hidden="true" />
            </span>
            <span className={cx('max-w-full truncate text-[15px] font-bold', active ? 'text-brand-700' : 'text-ink-2')}>{p.shortName}</span>
            <span className="max-w-full truncate text-xs text-ink-2">{p.mrn}</span>
          </button>
        )
      })}
    </div>
  )
}

export function PersonCard({ person, onClick, selected }: { person: Person; onClick?: () => void; selected?: boolean }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx(
        'block w-full rounded-2xl border-2 bg-white p-3 text-left shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]',
        selected ? 'border-brand-700' : 'border-transparent',
      )}
    >
      <div className="flex items-center gap-3 px-1 py-1.5">
        <span className="flex size-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <QrCode size={20} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate text-lg font-bold text-brand-700 uppercase">{person.name}</span>
        {onClick && <ChevronRight size={24} className="text-ink-2" aria-hidden="true" />}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-surface px-3 py-2.5 text-[15px] text-ink-2">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <IdCard size={18} className="text-brand-700" aria-hidden="true" />
          {person.mrn}
        </span>
        {person.phone && (
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Phone size={17} className="text-brand-700" aria-hidden="true" />
            {maskPhone(person.phone)}
          </span>
        )}
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1 text-sm font-semibold text-brand-700">
          <UserRound size={15} aria-hidden="true" />
          {person.relation}
        </span>
      </div>
    </Tag>
  )
}

/* ------------------------------------------------------------- Misc */

export function InfoNote({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'warn' }) {
  return (
    <p className={cx('rounded-r-xl border-l-4 px-4 py-3 text-[15px] leading-relaxed', tone === 'brand' ? 'border-sky bg-surface text-ink' : 'border-orange bg-warn-bg text-warn')}>
      {children}
    </p>
  )
}

export function Empty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Icon size={36} aria-hidden="true" />
      </span>
      <p className="mt-4 text-lg font-bold text-ink">{title}</p>
      {body && <p className="mt-1 text-[15px] text-ink-2">{body}</p>}
      {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
    </div>
  )
}

export function KV({ k, v, strong }: { k: string; v: ReactNode; strong?: boolean }) {
  return (
    <div className="flex gap-3 py-1 text-[15px]">
      <span className="w-32 shrink-0 text-ink-2">{k}</span>
      <span className={cx('min-w-0 flex-1 text-ink', strong && 'font-bold')}>{v}</span>
    </div>
  )
}

export function Dashed() {
  return <hr className="my-3 border-0 border-t-2 border-dashed border-line" />
}
