import { useEffect, useState } from 'react'
import {
  BellRing,
  Check,
  CircleDot,
  Clock3,
  FlaskConical,
  Megaphone,
  RefreshCw,
  Stethoscope,
  Ticket as TicketIcon,
  Trash2,
  UsersRound,
  WifiOff,
} from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import { Dashed, Empty, InfoNote, PersonChips, ScreenHeader } from '../kit'
import {
  ewtLabel,
  expectedCallTime,
  fmtDate,
  fmtTime,
  NOTIFY_AHEAD,
  PRIORITY_LABEL,
  STATUS_LABEL,
  type FlowStep,
  type Ticket,
} from '../model'
import { Button, ConfirmDialog, QrCode, cx } from '../ui'

const ACTIVE = ['WAITING', 'CALLED', 'IN_SERVICE', 'WAITING_CLS']

function Banner({ t }: { t: Ticket }) {
  if (t.status === 'CALLED')
    return (
      <div role="alert" className="flex items-center gap-3 rounded-2xl bg-stt px-4 py-3 text-white">
        <Megaphone size={26} className="shrink-0 animate-soft-blink" aria-hidden="true" />
        <p className="text-[17px] font-bold">Đến lượt bạn! Mời vào {t.room}{t.location ? ` – ${t.location}` : ''}.</p>
      </div>
    )
  if (t.status === 'WAITING' && t.ahead <= NOTIFY_AHEAD)
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-warn-bg px-4 py-3 text-warn">
        <BellRing size={24} className="shrink-0" aria-hidden="true" />
        <p className="text-[16px] font-semibold">Sắp đến lượt – vui lòng có mặt tại khu vực chờ.</p>
      </div>
    )
  if (t.status === 'IN_SERVICE')
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-brand-800">
        <Stethoscope size={24} className="shrink-0" aria-hidden="true" />
        <p className="text-[16px] font-semibold">Bạn đang được bác sĩ thăm khám.</p>
      </div>
    )
  if (t.status === 'WAITING_CLS')
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-brand-800">
        <FlaskConical size={24} className="shrink-0" aria-hidden="true" />
        <p className="text-[16px] font-semibold">Thực hiện cận lâm sàng theo lộ trình bên dưới, sau đó quay lại phòng khám để bác sĩ đọc kết quả.</p>
      </div>
    )
  return null
}

function FlowList({ steps }: { steps: FlowStep[] }) {
  if (steps.length < 2) return null
  return (
    <section className="mt-4">
      <h3 className="text-base font-bold text-ink">Lộ trình khám</h3>
      <ol className="mt-2">
        {steps.map((s, i) => {
          const done = s.status === 'COMPLETED'
          const now = s.status === 'IN_PROGRESS' || s.status === 'CALLED'
          return (
            <li key={s.id} className="relative flex gap-3 pb-4 last:pb-0">
              {i < steps.length - 1 && <span aria-hidden="true" className={cx('absolute top-8 left-[15px] h-[calc(100%-24px)] w-0.5', done ? 'bg-stt' : 'bg-line')} />}
              <span className={cx('relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full', done ? 'bg-stt text-white' : now ? 'bg-brand-700 text-white' : 'border-2 border-line bg-white text-ink-2')}>
                {done ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <CircleDot size={16} aria-hidden="true" />}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className={cx('text-[16px] font-semibold', now ? 'text-brand-700' : 'text-ink')}>{s.label}</p>
                <p className="text-sm text-ink-2">
                  {[s.room, s.location].filter(Boolean).join(' · ') || 'Chờ phân phòng'}
                  {s.ticket ? ` · STT ${s.ticket}` : ''}
                </p>
                <p className={cx('text-sm font-semibold', done ? 'text-stt' : now ? 'text-brand-700' : 'text-ink-2')}>
                  {done ? (s.resultAt ? 'Đã có kết quả' : 'Hoàn thành') : s.status === 'CALLED' ? 'Đã gọi' : s.status === 'IN_PROGRESS' ? 'Đang thực hiện' : s.status === 'SKIPPED' ? 'Bỏ lượt' : 'Chờ thực hiện'}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function TicketCard({ t, person, onCancel }: { t: Ticket; person?: Person; onCancel: () => void }) {
  const called = t.status === 'CALLED' || t.status === 'IN_SERVICE'
  const at = expectedCallTime(t.ewt)
  const total = Math.max(t.ahead + 1, 1)
  return (
    <article className="rounded-3xl border border-line/70 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
      <p className="text-center text-xl font-bold tracking-wide text-brand-700">PHIẾU SỐ THỨ TỰ</p>
      <p className="mt-0.5 text-center text-[15px] font-bold text-ink uppercase">{t.service}</p>
      <p className="mt-1 text-center text-[26px] leading-tight font-bold text-stt">{t.room}</p>
      {t.location && <p className="text-center text-[15px] text-ink-2">{t.location}</p>}

      <div className="mt-4 flex justify-center">
        <div className={cx('relative flex size-40 flex-col items-center justify-center rounded-full border-[3px] bg-stt-bg', called ? 'border-stt animate-live-ring' : 'border-stt')}>
          <span className="text-sm font-medium text-stt">Số thứ tự</span>
          <span className="text-[64px] leading-none font-extrabold text-stt tabular">{t.ticketNo}</span>
        </div>
      </div>
      <p className="mt-3 text-center">
        <span className={cx('inline-flex rounded-full px-4 py-1.5 text-[15px] font-bold', called ? 'bg-stt text-white' : 'bg-brand-50 text-brand-700')}>{STATUS_LABEL[t.status]}</span>
      </p>
      {t.priorityReason && <p className="mt-2 text-center text-sm font-semibold text-orange">{PRIORITY_LABEL[t.priorityReason]}</p>}

      <div className="mt-4"><Banner t={t} /></div>

      {t.status === 'WAITING' && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-brand-100 bg-brand-50/60 px-3 py-3 text-center">
              <p className="flex items-center justify-center gap-1.5 text-sm text-brand-700"><UsersRound size={16} aria-hidden="true" />Còn phía trước</p>
              <p className="mt-1 text-[28px] leading-none font-bold text-brand-700 tabular">{t.ahead}</p>
              <p className="text-sm text-ink-2">người</p>
            </div>
            <div className="rounded-2xl border border-brand-100 bg-brand-50/60 px-3 py-3 text-center">
              <p className="flex items-center justify-center gap-1.5 text-sm text-brand-700"><Clock3 size={16} aria-hidden="true" />Giờ dự kiến</p>
              <p className="mt-1 text-[28px] leading-none font-bold text-brand-700 tabular">{at ? fmtTime(at) : '--:--'}</p>
              <p className="text-sm text-ink-2">{ewtLabel(t.ewt)}</p>
            </div>
          </div>
          <div className="mt-4" aria-hidden="true">
            <div className="h-2.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full bg-[linear-gradient(90deg,#2ab3f0,#0052d4)] transition-all" style={{ width: `${Math.max(6, 100 / total)}%` }} />
            </div>
          </div>
          <p className="mt-2 text-center text-sm text-ink-2">
            Thời gian chờ dự kiến (EWT) được tính theo nhịp khám thực tế của bác sĩ và tự cập nhật khi hàng đợi thay đổi.
          </p>
        </>
      )}

      <FlowList steps={t.flow} />

      <Dashed />
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1 space-y-1 text-[15px]">
          <p><span className="text-ink-2">Họ tên: </span><b className="uppercase">{person?.name}</b></p>
          <p><span className="text-ink-2">Mã người bệnh: </span><b>{person?.mrn}</b></p>
          <p><span className="text-ink-2">Mã phiếu: </span><b>{t.ticket}</b></p>
          <p><span className="text-ink-2">Ngày khám: </span><b>{fmtDate(new Date())}</b></p>
        </div>
        <div className="shrink-0 rounded-xl border border-line p-1.5"><QrCode value={`${person?.mrn}-${t.ticket}`} size={88} /></div>
      </div>
      <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-sm text-ink-2 italic">Ghi chú: Số thứ tự chỉ có giá trị trong ngày khám.</p>
      {t.canCancel && (
        <Button variant="danger" size="md" className="mt-4" onClick={onCancel}>
          <Trash2 size={20} aria-hidden="true" /> Hủy lượt khám
        </Button>
      )}
    </article>
  )
}

export default function QueueTracking({
  nav,
  people,
  initialPersonId,
  tickets,
  offline,
  onRefresh,
  onCancel,
}: {
  nav: Nav
  people: Person[]
  initialPersonId?: string
  tickets: Ticket[]
  offline: boolean
  onRefresh: () => void
  onCancel: (t: Ticket) => Promise<unknown>
}) {
  const firstWithTicket = people.find((p) => tickets.some((t) => t.personId === p.id && ACTIVE.includes(t.status)))?.id
  const [personId, setPersonId] = useState(initialPersonId ?? firstWithTicket ?? people[0]?.id ?? '')
  const [confirm, setConfirm] = useState<Ticket | null>(null)
  const [updatedAt, setUpdatedAt] = useState(new Date())
  const person = people.find((p) => p.id === personId)
  const list = tickets.filter((t) => t.personId === personId && ACTIVE.includes(t.status))

  useEffect(() => setUpdatedAt(new Date()), [tickets])

  return (
    <div className="min-h-full">
      <ScreenHeader
        title="Theo dõi lượt khám"
        onBack={nav.back}
        right={
          <button type="button" onClick={onRefresh} aria-label="Làm mới" className="flex size-12 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50">
            <RefreshCw size={24} aria-hidden="true" />
          </button>
        }
      />
      <div className="bg-white">
        <PersonChips people={people} value={personId} onChange={setPersonId} />
      </div>
      <div className="space-y-4 px-4 pt-4 pb-10">
        {offline ? (
          <InfoNote tone="warn">
            <WifiOff size={16} className="mr-1 inline align-[-2px]" aria-hidden="true" />
            Mất kết nối – đang hiển thị dữ liệu đồng bộ gần nhất lúc {fmtTime(updatedAt)}.
          </InfoNote>
        ) : (
          <p className="flex items-center justify-center gap-2 text-sm text-ink-2">
            <span className="size-2 animate-soft-blink rounded-full bg-stt" aria-hidden="true" /> Cập nhật trực tiếp · {fmtTime(updatedAt)}
          </p>
        )}

        {list.length === 0 ? (
          <Empty
            icon={TicketIcon}
            title="Không tìm thấy thông tin khám"
            body={`${person?.name ?? 'Hồ sơ này'} hiện chưa có lượt khám nào trong hàng đợi hôm nay.`}
            action={<Button onClick={() => nav.push({ name: 'checkin', personId })}>Lấy số khám</Button>}
          />
        ) : (
          list.map((t) => <TicketCard key={t.id} t={t} person={person} onCancel={() => setConfirm(t)} />)
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        action="hủy lượt khám"
        userName={person?.name ?? ''}
        icon={Trash2}
        tone="danger"
        confirmLabel="Hủy lượt khám"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) void onCancel(confirm)
          setConfirm(null)
        }}
      >
        Số thứ tự {confirm?.ticket} tại {confirm?.room} sẽ bị hủy và không thể khôi phục.
      </ConfirmDialog>
    </div>
  )
}
