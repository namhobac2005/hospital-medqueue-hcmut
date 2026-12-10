import {
  Bell,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FlaskConical,
  Headset,
  HeartPulse,
  History,
  BookOpenText,
  ReceiptText,
  Ticket as TicketIcon,
  Timer,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import { ewtLabel, fmtDate, fmtTime, STATUS_LABEL, type Booking, type Ticket } from '../model'
import { HospitalMark, cx } from '../ui'

type Feature = { label: string; Icon: LucideIcon; accent: string; go: (nav: Nav) => void }

/** Lưới chức năng theo bố cục UMP: 4 cột, ô bo tròn, nhãn 2 dòng. */
export const FEATURES: Feature[] = [
  { label: 'Lấy số khám', Icon: TicketIcon, accent: '#ff6b12', go: (n) => n.push({ name: 'checkin' }) },
  { label: 'Theo dõi lượt khám', Icon: Timer, accent: '#4caf1f', go: (n) => n.push({ name: 'queue' }) },
  { label: 'Đặt khám', Icon: CalendarPlus, accent: '#e53950', go: (n) => n.push({ name: 'book' }) },
  { label: 'Lịch sử đặt khám', Icon: CalendarClock, accent: '#ffa000', go: (n) => n.push({ name: 'appointments' }) },
  { label: 'Lịch sử khám', Icon: History, accent: '#0052d4', go: (n) => n.push({ name: 'visits' }) },
  { label: 'Kết quả cận lâm sàng', Icon: FlaskConical, accent: '#2ab3f0', go: (n) => n.push({ name: 'visits', mode: 'results' }) },
  { label: 'Hồ sơ người bệnh', Icon: UsersRound, accent: '#7b4dd8', go: (n) => n.push({ name: 'profiles' }) },
  { label: 'Thanh toán viện phí', Icon: CreditCard, accent: '#ffa000', go: (n) => n.soon('Thanh toán viện phí') },
  { label: 'Hoá đơn', Icon: ReceiptText, accent: '#ff6b12', go: (n) => n.soon('Hoá đơn') },
  { label: 'Hồ sơ sức khoẻ', Icon: HeartPulse, accent: '#e53950', go: (n) => n.soon('Hồ sơ sức khoẻ') },
  { label: 'Hướng dẫn sử dụng', Icon: BookOpenText, accent: '#0052d4', go: (n) => n.soon('Hướng dẫn sử dụng') },
  { label: 'Lắng nghe khách hàng', Icon: Headset, accent: '#ff6b12', go: (n) => n.soon('Lắng nghe khách hàng') },
]

function ActiveTicketCard({ ticket, person, onOpen }: { ticket: Ticket; person?: Person; onOpen: () => void }) {
  const called = ticket.status === 'CALLED'
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cx(
        'block w-full rounded-3xl p-4 text-left text-white shadow-[0_12px_24px_-12px_rgba(0,60,170,0.7)]',
        called ? 'bg-[linear-gradient(135deg,#2e9a14,#4caf1f)]' : 'bg-[linear-gradient(135deg,#0047c2,#2a7bf6)]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold opacity-90">Lượt khám hôm nay · {person?.name}</span>
        <ChevronRight size={20} aria-hidden="true" />
      </div>
      <div className="mt-2 flex items-center gap-4">
        <div className="flex size-[84px] shrink-0 flex-col items-center justify-center rounded-full bg-white text-ink">
          <span className="text-[11px] font-semibold text-ink-2">Số thứ tự</span>
          <span className={cx('text-3xl leading-none font-extrabold tabular', called ? 'text-stt' : 'text-brand-700')}>{ticket.ticketNo}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{ticket.room}</p>
          <p className="truncate text-sm opacity-90">{ticket.service}</p>
          <p className="mt-1.5 inline-flex rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">{STATUS_LABEL[ticket.status]}</p>
        </div>
      </div>
      {ticket.status === 'WAITING' && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-white/15 py-2">
            <p className="text-xs opacity-85">Phía trước còn</p>
            <p className="text-xl font-bold tabular">{ticket.ahead} người</p>
          </div>
          <div className="rounded-2xl bg-white/15 py-2">
            <p className="text-xs opacity-85">Thời gian chờ dự kiến</p>
            <p className="text-xl font-bold tabular">{ewtLabel(ticket.ewt)}</p>
          </div>
        </div>
      )}
    </button>
  )
}

export default function HomeTab({
  nav,
  account,
  people,
  tickets,
  bookings,
  unread,
  onOpenNotifications,
}: {
  nav: Nav
  account: Person
  people: Person[]
  tickets: Ticket[]
  bookings: Booking[]
  unread: number
  onOpenNotifications: () => void
}) {
  const active = tickets.filter((t) => ['WAITING', 'CALLED', 'IN_SERVICE', 'WAITING_CLS'].includes(t.status))
  const upcoming = bookings.filter((b) => b.status === 'upcoming').sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime())[0]
  const nameOf = (id: string) => people.find((p) => p.id === id)

  return (
    <div className="pb-8">
      <section className="relative overflow-hidden bg-[linear-gradient(170deg,#cfe0ff_0%,#e6efff_55%,#f3f6fb_100%)] px-4 pt-6 pb-4">
        <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-white/40" />
        <div aria-hidden="true" className="pointer-events-none absolute top-24 -left-20 size-44 rounded-full bg-white/30" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HospitalMark size={36} />
            <p className="text-[15px] font-medium text-brand-800">Hệ thống điều phối hàng đợi khám bệnh</p>
          </div>
          <button type="button" onClick={onOpenNotifications} aria-label={`Thông báo, ${unread} chưa đọc`} className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-white/70 text-brand-700">
            <Bell size={22} aria-hidden="true" />
            {unread > 0 && <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-bad" />}
          </button>
        </div>
        <h1 className="relative mt-2 text-[40px] leading-tight font-extrabold tracking-tight text-brand-700">Smart Queue</h1>
        <p className="relative text-base text-brand-900">Xin chào, <b>{account.name}</b></p>

        <div className="relative mt-4 rounded-3xl bg-white/75 p-4 shadow-[0_8px_24px_-12px_rgba(0,60,170,0.25)] backdrop-blur">
          <h2 className="px-1 text-xl font-medium text-brand-700">Chức năng</h2>
          <ul className="mt-3 grid grid-cols-4 gap-x-1 gap-y-4">
            {FEATURES.map((f) => (
              <li key={f.label}>
                <button type="button" onClick={() => f.go(nav)} className="group flex w-full flex-col items-center gap-1.5">
                  <span className="flex size-[62px] items-center justify-center rounded-2xl border border-brand-100 bg-white shadow-[0_4px_10px_-6px_rgba(0,60,170,0.35)] transition group-active:scale-95">
                    <f.Icon size={30} strokeWidth={1.9} style={{ color: f.accent }} aria-hidden="true" />
                  </span>
                  <span className="line-clamp-2 text-center text-[13px] leading-tight font-semibold text-brand-800">{f.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="space-y-4 px-4">
        {active.length > 0 && (
          <section>
            <h2 className="mb-2.5 px-1 text-xl font-medium text-ink">Lượt khám đang theo dõi</h2>
            <div className="space-y-3">
              {active.map((t) => (
                <ActiveTicketCard key={t.id} ticket={t} person={nameOf(t.personId)} onOpen={() => nav.push({ name: 'queue', personId: t.personId })} />
              ))}
            </div>
          </section>
        )}

        {active.length === 0 && (
          <button
            type="button"
            onClick={() => nav.push({ name: 'checkin' })}
            className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]"
          >
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-warn-bg text-orange">
              <TicketIcon size={28} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold text-ink">Bạn đã đến bệnh viện?</span>
              <span className="block text-[15px] text-ink-2">Lấy số khám để theo dõi số thứ tự và thời gian chờ dự kiến ngay trên điện thoại.</span>
            </span>
            <ChevronRight size={22} className="text-ink-2" aria-hidden="true" />
          </button>
        )}

        {upcoming && (
          <section>
            <div className="mb-2.5 flex items-center justify-between px-1">
              <h2 className="text-xl font-medium text-ink">Lịch khám sắp tới</h2>
              <button type="button" onClick={() => nav.push({ name: 'appointments' })} className="min-h-10 px-1 text-base font-medium text-brand-700">
                Xem thêm
              </button>
            </div>
            <button
              type="button"
              onClick={() => nav.push({ name: 'appointments', personId: upcoming.personId })}
              className="flex w-full items-stretch gap-3 rounded-3xl bg-white p-4 text-left shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]"
            >
              <span className="w-1.5 shrink-0 rounded-full bg-brand-700" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink-2">{nameOf(upcoming.personId)?.name}</span>
                <span className="block truncate text-lg font-bold text-ink uppercase">{upcoming.department}</span>
                <span className="block truncate text-[15px] text-ink-2">BS. {upcoming.doctorName} · {upcoming.room}</span>
                <span className="mt-1.5 inline-flex items-center gap-1.5 text-[15px] font-bold text-brand-700 tabular">
                  <ClipboardList size={17} aria-hidden="true" />
                  {fmtTime(upcoming.scheduledAt)} · {fmtDate(upcoming.scheduledAt)}
                </span>
              </span>
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
