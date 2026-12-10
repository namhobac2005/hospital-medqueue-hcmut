import { useMemo, useState } from 'react'
import {
  CalendarDays,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
  HeartPulse,
  Search,
  Stethoscope,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import type { DoctorOption } from '../api'
import { Dashed, Empty, InfoNote, KV, ScreenHeader } from '../kit'
import { fmtDate, fmtWeekday } from '../model'
import { Button, cx } from '../ui'
import ChooseProfile, { type ProfileHandlers } from './ChooseProfile'

export type BookingDraft = { personId: string; doctor: DoctorOption; at: Date; note: string }

type Method = 'specialty' | 'doctor' | 'date'
type Step = 'profile' | 'specialty' | 'doctor' | 'date' | 'time' | 'confirm' | 'done'

const SEQUENCE: Record<Method, Step[]> = {
  specialty: ['specialty', 'doctor', 'date', 'time', 'confirm'],
  doctor: ['doctor', 'date', 'time', 'confirm'],
  date: ['date', 'specialty', 'doctor', 'time', 'confirm'],
}

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const WEEKDAY_LONG = ['Chủ nhật', 'thứ 2', 'thứ 3', 'thứ 4', 'thứ 5', 'thứ 6', 'thứ 7']
const MORNING = ['07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30']
const AFTERNOON = ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30']
const BOOKING_WINDOW_DAYS = 30

type Session = { day: number; part: 'Sáng' | 'Chiều' }

/** Lịch làm việc mô phỏng theo bác sĩ (ổn định theo id) – sẽ thay bằng lịch đồng bộ từ HIS. */
function scheduleOf(doctorId: string): Session[] {
  let h = 0
  for (const ch of doctorId) h = (h * 33 + ch.charCodeAt(0)) >>> 0
  const out: Session[] = []
  for (let day = 1; day <= 6; day += 1) {
    const bits = (h >> (day * 2)) & 3
    if (bits === 0 || bits === 3) out.push({ day, part: 'Sáng' })
    if (bits === 1 || bits === 3) out.push({ day, part: 'Chiều' })
  }
  return out.length ? out : [{ day: 2, part: 'Sáng' }]
}

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function MethodSheet({ onPick, onClose }: { onPick: (m: Method | 'appointment') => void; onClose: () => void }) {
  const items: { id: Method | 'appointment'; title: string; body: string; Icon: LucideIcon; tint: string }[] = [
    { id: 'appointment', title: 'Khám theo lịch hẹn', body: 'Dành cho người bệnh có lịch hẹn tái khám', Icon: CalendarHeart, tint: '#e53950' },
    { id: 'specialty', title: 'Khám theo chuyên khoa', body: 'Chọn chuyên khoa theo bệnh lý', Icon: HeartPulse, tint: '#e53950' },
    { id: 'date', title: 'Khám theo ngày', body: 'Chọn ngày khám mong muốn', Icon: CalendarDays, tint: '#ff6b12' },
    { id: 'doctor', title: 'Khám theo bác sĩ', body: 'Chọn bác sĩ mong muốn', Icon: UserRound, tint: '#0052d4' },
  ]
  return (
    <div className="absolute inset-0 z-50 flex animate-fade-in flex-col bg-[rgba(30,34,44,0.82)] px-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Chọn hình thức đặt khám">
      <div className="flex justify-end pt-5">
        <button type="button" onClick={onClose} aria-label="Đóng" className="flex size-14 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white">
          <X size={28} aria-hidden="true" />
        </button>
      </div>
      <h2 className="mt-14 text-center text-[26px] font-bold text-white">Chọn hình thức đặt khám</h2>
      <div className="mt-6 space-y-3.5">
        {items.map((it) => (
          <button key={it.id} type="button" onClick={() => onPick(it.id)} className="flex w-full animate-rise items-center gap-4 rounded-[28px] bg-white p-4 text-left">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface">
              <it.Icon size={30} style={{ color: it.tint }} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold text-ink">{it.title}</span>
              <span className="block text-[15px] text-ink-2">{it.body}</span>
            </span>
            <ChevronRight className="text-brand-700" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  )
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
      <Search size={22} className="text-ink-2" aria-hidden="true" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-ink-2/70" />
    </label>
  )
}

function Calendar({ value, onPick, enabled }: { value: string; onPick: (iso: string) => void; enabled: (d: Date) => boolean }) {
  const today = startOfToday()
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const last = new Date(today.getTime() + BOOKING_WINDOW_DAYS * 86400_000)
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const lead = month.getDay()
  const canPrev = month > new Date(today.getFullYear(), today.getMonth(), 1)
  const canNext = new Date(month.getFullYear(), month.getMonth() + 1, 1) <= last
  return (
    <div>
      <div className="flex items-center justify-between px-1">
        <button type="button" disabled={!canPrev} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Tháng trước" className={cx('flex size-12 items-center justify-center rounded-xl', canPrev ? 'bg-brand-700 text-white' : 'bg-surface text-ink-2/50')}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <p className="text-xl font-bold text-brand-700">Tháng {month.getMonth() + 1} - {month.getFullYear()}</p>
        <button type="button" disabled={!canNext} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Tháng sau" className={cx('flex size-12 items-center justify-center rounded-xl', canNext ? 'bg-brand-700 text-white' : 'bg-surface text-ink-2/50')}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY.map((w) => (
          <span key={w} className="pb-1 text-[15px] font-bold text-ink">{w}</span>
        ))}
        {Array.from({ length: lead }).map((_, i) => <span key={`l${i}`} />)}
        {Array.from({ length: days }).map((_, i) => {
          const d = new Date(month.getFullYear(), month.getMonth(), i + 1)
          const iso = isoOf(d)
          const isToday = iso === isoOf(today)
          const ok = d > today && d <= last && enabled(d)
          const selected = iso === value
          return (
            <button
              key={iso}
              type="button"
              disabled={!ok}
              onClick={() => onPick(iso)}
              aria-pressed={selected}
              aria-label={`${fmtWeekday(d)} ${fmtDate(d)}${ok ? '' : ', không thể chọn'}`}
              className={cx(
                'relative flex aspect-square items-center justify-center rounded-lg text-lg font-bold tabular',
                selected ? 'bg-brand-700 text-white ring-4 ring-brand-200' : isToday ? 'bg-white text-ink-2 ring-2 ring-ink-2/50' : ok ? 'bg-sky text-white' : 'bg-surface text-ink-2/60',
              )}
            >
              {i + 1}
              {isToday && <span className="absolute -bottom-1.5 rounded-full bg-ink-2 px-1.5 text-[9px] leading-4 text-white">Hôm nay</span>}
            </button>
          )
        })}
      </div>
      <div className="mt-6"><InfoNote>Chọn ngày có <b className="text-sky">màu xanh dương</b> để đặt khám.</InfoNote></div>
      <ul className="mt-3 space-y-1.5 px-1 text-[15px] text-ink-2">
        <li className="flex items-center gap-2"><span className="size-5 rounded bg-sky" />Ngày có thể chọn khám</li>
        <li className="flex items-center gap-2"><span className="size-5 rounded border border-line bg-surface" />Ngày không chọn khám</li>
        <li className="flex items-center gap-2"><span className="size-5 rounded border border-orange bg-warn-bg" />Ngày Lễ, Tết</li>
      </ul>
    </div>
  )
}

export default function BookingFlow({
  nav,
  people,
  doctors,
  onSubmit,
  ...handlers
}: {
  nav: Nav
  people: Person[]
  doctors: DoctorOption[]
  onSubmit: (d: BookingDraft) => Promise<void>
} & ProfileHandlers) {
  const [personId, setPersonId] = useState(people[0]?.id ?? '')
  const [method, setMethod] = useState<Method | null>(null)
  const [picking, setPicking] = useState(false)
  const [idx, setIdx] = useState(-1)
  const [dept, setDept] = useState<string | null>(null)
  const [doctor, setDoctor] = useState<DoctorOption | null>(null)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [note, setNote] = useState('')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const person = people.find((p) => p.id === personId)

  const step: Step = done ? 'done' : idx < 0 || !method ? 'profile' : SEQUENCE[method][idx]
  const next = () => { setQuery(''); setIdx((i) => i + 1) }
  const back = () => {
    setQuery('')
    setError('')
    if (idx <= 0) { setIdx(-1); setMethod(null); return }
    setIdx((i) => i - 1)
  }

  const departments = useMemo(() => {
    const map = new Map<string, number>()
    for (const d of doctors) map.set(d.department_name, (map.get(d.department_name) ?? 0) + 1)
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'vi'))
  }, [doctors])

  const dayOf = (iso: string) => new Date(`${iso}T00:00:00`).getDay()
  const worksOn = (doc: DoctorOption, day: number) => scheduleOf(doc.doctor_id).some((s) => s.day === day)

  const doctorList = doctors.filter(
    (d) =>
      (!dept || d.department_name === dept) &&
      (!date || method !== 'date' || worksOn(d, dayOf(date))) &&
      (!query.trim() || `${d.full_name} ${d.department_name} ${d.specialization ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())),
  )

  const sessionsOnDate = doctor && date ? scheduleOf(doctor.doctor_id).filter((s) => s.day === dayOf(date)) : []
  const at = date && time ? new Date(`${date}T${time}:00+07:00`) : null

  if (step === 'profile')
    return (
      <>
        <ChooseProfile
          nav={nav}
          title="Đặt khám"
          people={people}
          value={personId}
          onChange={setPersonId}
          onNext={(id) => { setPersonId(id); setPicking(true) }}
          handlers={handlers}
        />
        {picking && (
          <MethodSheet
            onClose={() => setPicking(false)}
            onPick={(m) => {
              setPicking(false)
              if (m === 'appointment') return nav.soon('Khám theo lịch hẹn')
              setMethod(m)
              setDept(null); setDoctor(null); setDate(''); setTime('')
              setIdx(0)
            }}
          />
        )}
      </>
    )

  if (step === 'done' && at && doctor)
    return (
      <div className="min-h-full">
        <ScreenHeader title="Đặt khám thành công" onHome={nav.home} />
        <div className="space-y-4 px-4 pt-5 pb-10">
          <div className="flex flex-col items-center text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-stt-bg text-stt"><CircleCheckBig size={44} aria-hidden="true" /></span>
            <p className="mt-3 text-xl font-bold text-ink">Đã ghi nhận lịch khám</p>
            <p className="text-[15px] text-ink-2">Hệ thống sẽ nhắc lịch trước ngày khám qua ứng dụng.</p>
          </div>
          <section className="rounded-3xl bg-white p-5 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
            <p className="text-center text-xl font-bold text-brand-700">PHIẾU ĐẶT KHÁM</p>
            <p className="mt-1 text-center font-bold text-ink uppercase">{doctor.department_name}</p>
            <p className="mt-1 text-center text-2xl font-bold text-stt">{doctor.clinic_name}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-brand-100 bg-brand-50/60 py-3 text-center"><p className="text-sm text-brand-700">Ngày khám</p><p className="text-xl font-bold text-brand-700 tabular">{fmtDate(at)}</p></div>
              <div className="rounded-2xl border border-brand-100 bg-brand-50/60 py-3 text-center"><p className="text-sm text-brand-700">Giờ dự kiến</p><p className="text-xl font-bold text-brand-700 tabular">{time}</p></div>
            </div>
            <Dashed />
            <KV k="Họ tên" v={person?.name} strong />
            <KV k="Mã người bệnh" v={person?.mrn} />
            <KV k="Bác sĩ" v={doctor.full_name} />
          </section>
          <Button onClick={() => nav.soon('Thanh toán phí khám')}>Thanh toán phí khám</Button>
          <Button variant="secondary" onClick={() => { nav.back(); nav.push({ name: 'appointments', personId }) }}>Xem lịch sử đặt khám</Button>
        </div>
      </div>
    )

  const titles: Record<Step, string> = {
    profile: 'Đặt khám',
    specialty: 'Chọn chuyên khoa',
    doctor: 'Chọn bác sĩ',
    date: 'Chọn ngày khám',
    time: 'Chọn giờ khám',
    confirm: 'Xác nhận thông tin',
    done: '',
  }

  return (
    <div className="min-h-full">
      <ScreenHeader title={titles[step]} subtitle={person?.name} onBack={back} onHome={nav.home} />

      {step === 'specialty' && (
        <div className="space-y-3 px-4 pt-4 pb-10">
          <SearchBox value={query} onChange={setQuery} placeholder="Tìm nhanh chuyên khoa" />
          {departments
            .filter(([name]) => !query.trim() || name.toLowerCase().includes(query.trim().toLowerCase()))
            .filter(([name]) => method !== 'date' || doctors.some((d) => d.department_name === name && worksOn(d, dayOf(date))))
            .map(([name, count]) => (
              <button key={name} type="button" onClick={() => { setDept(name); next() }} className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold text-ink uppercase">{name}</span>
                  <span className="mt-1 block text-[15px] text-ink-2">Khám, tư vấn, điều trị · {count} bác sĩ</span>
                </span>
                <ChevronRight className="text-ink-2" aria-hidden="true" />
              </button>
            ))}
          {departments.length === 0 && <Empty icon={Stethoscope} title="Chưa có chuyên khoa nhận đặt khám" />}
        </div>
      )}

      {step === 'doctor' && (
        <div className="space-y-3 px-4 pt-4 pb-10">
          <SearchBox value={query} onChange={setQuery} placeholder="Tìm kiếm bác sĩ..." />
          {method === 'doctor' && (
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {[null, ...departments.map(([n]) => n)].map((n) => (
                <button key={n ?? 'all'} type="button" onClick={() => setDept(n)} className={cx('min-h-11 shrink-0 rounded-full border px-4 text-[15px] font-semibold whitespace-nowrap', dept === n ? 'border-brand-700 bg-brand-700 text-white' : 'border-line bg-white text-ink-2')}>
                  {n ?? 'Tất cả chuyên khoa'}
                </button>
              ))}
            </div>
          )}
          {doctorList.length === 0 && <Empty icon={Stethoscope} title="Không có bác sĩ phù hợp" body="Thử chọn chuyên khoa hoặc ngày khác." />}
          {doctorList.map((d) => {
            const sessions = scheduleOf(d.doctor_id).filter((s) => method !== 'date' || s.day === dayOf(date))
            return (
              <article key={d.doctor_id} className="rounded-3xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
                <div className="flex gap-3.5">
                  <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><UserRound size={40} aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="inline-block rounded-xl bg-brand-50 px-3 py-1.5 text-[17px] font-bold text-brand-700">BS. {d.full_name}</p>
                    {d.specialization && <p className="mt-1.5 text-[15px] text-ink-2">{d.specialization}</p>}
                  </div>
                </div>
                <Dashed />
                <KV k="Chuyên khoa" v={<b className="uppercase">{d.department_name}</b>} />
                <KV k="Phòng khám" v={`${d.clinic_name}${d.location ? ` – ${d.location}` : ''}`} />
                <div className="mt-2 space-y-2">
                  {sessions.map((s) => (
                    <div key={`${s.day}${s.part}`} className="flex items-center gap-3">
                      <span className="w-32 shrink-0 text-[15px] text-ink-2">Buổi khám</span>
                      <span className={cx('flex-1 text-[17px] font-bold', s.part === 'Sáng' ? 'text-stt' : 'text-orange')}>{s.part} {WEEKDAY_LONG[s.day]}</span>
                      <button type="button" onClick={() => { setDoctor(d); setDept(d.department_name); next() }} className="min-h-10 rounded-xl bg-brand-700 px-5 text-[15px] font-bold text-white">
                        Chọn
                      </button>
                    </div>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {step === 'date' && (
        <div className="px-3 pt-5 pb-10">
          <Calendar value={date} onPick={(iso) => { setDate(iso); setTime(''); next() }} enabled={(d) => d.getDay() !== 0 && (!doctor || worksOn(doctor, d.getDay()))} />
        </div>
      )}

      {step === 'time' && (
        <div className="space-y-5 px-4 pt-5 pb-10">
          <p className="text-center text-lg font-bold text-ink">{date && `${fmtWeekday(new Date(`${date}T00:00:00`))}, ${fmtDate(new Date(`${date}T00:00:00`))}`}</p>
          {(['Sáng', 'Chiều'] as const).map((part) => {
            const has = sessionsOnDate.some((s) => s.part === part)
            const slots = part === 'Sáng' ? MORNING : AFTERNOON
            return (
              <section key={part}>
                <h2 className={cx('mb-2 text-lg font-bold', part === 'Sáng' ? 'text-stt' : 'text-orange')}>Buổi {part.toLowerCase()}</h2>
                {has ? (
                  <div className="grid grid-cols-4 gap-2">
                    {slots.map((s) => (
                      <button key={s} type="button" onClick={() => { setTime(s); next() }} className={cx('min-h-12 rounded-xl border text-[16px] font-bold tabular', time === s ? 'border-brand-700 bg-brand-700 text-white' : 'border-brand-200 bg-white text-brand-700')}>
                        {s}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl bg-white px-4 py-3 text-[15px] text-ink-2">Bác sĩ không có lịch khám buổi này.</p>
                )}
              </section>
            )
          })}
        </div>
      )}

      {step === 'confirm' && doctor && at && (
        <div className="space-y-4 px-4 pt-4 pb-10">
          <section className="rounded-3xl bg-white p-5 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
            <h2 className="text-lg font-bold text-brand-700">Thông tin người bệnh</h2>
            <KV k="Họ tên" v={person?.name} strong />
            <KV k="Mã người bệnh" v={person?.mrn} />
            <KV k="Ngày sinh" v={person?.dob} />
            <KV k="Số BHYT" v={person?.bhyt} />
            <Dashed />
            <h2 className="text-lg font-bold text-brand-700">Thông tin đặt khám</h2>
            <KV k="Chuyên khoa" v={<b className="uppercase">{doctor.department_name}</b>} />
            <KV k="Bác sĩ" v={`BS. ${doctor.full_name}`} />
            <KV k="Phòng khám" v={doctor.clinic_name} />
            <KV k="Ngày khám" v={<b className="text-brand-700">{fmtDate(at)}</b>} />
            <KV k="Giờ dự kiến" v={<b className="text-brand-700">{time}</b>} />
          </section>
          <label className="block">
            <span className="text-[15px] font-semibold text-ink">Triệu chứng / lý do khám (không bắt buộc)</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="Ví dụ: đau đầu kéo dài 3 ngày" className="mt-1.5 w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-[17px] outline-none focus:border-brand-700" />
          </label>
          <InfoNote>Vào ngày khám, vui lòng đến trước giờ dự kiến 15 phút và <b>lấy số khám</b> trên ứng dụng để vào hàng đợi.</InfoNote>
          {error && <p role="alert" className="rounded-xl bg-bad-bg px-4 py-3 text-[15px] font-semibold text-bad">{error}</p>}
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setError('')
              try {
                await onSubmit({ personId, doctor, at, note: note.trim() })
                setDone(true)
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Không thể đặt khám')
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy ? 'Đang đặt khám…' : 'Xác nhận đặt khám'}
          </Button>
        </div>
      )}
    </div>
  )
}
