import { useState } from 'react'
import { CalendarX2, Download, Trash2 } from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import { Dashed, Empty, PersonChips, PillTabs, ScreenHeader } from '../kit'
import { fmtDate, fmtTime, type Booking } from '../model'
import { Button, ConfirmDialog, QrCode, cx } from '../ui'

type Filter = 'upcoming' | 'done' | 'cancelled'

function BookingTicket({ b, person, onCancel, onDownload }: { b: Booking; person?: Person; onCancel: () => void; onDownload: () => void }) {
  const end = new Date(b.scheduledAt.getTime() + 60 * 60_000)
  return (
    <article className="rounded-3xl border border-line/70 bg-white p-5 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
      <p className="text-center text-[17px] font-bold text-ink">Smart Queue · Phiếu khám điện tử</p>
      <Dashed />
      <p className="text-center text-2xl font-bold tracking-wide text-brand-700">PHIẾU KHÁM BỆNH</p>
      <p className="mt-1 text-center text-[16px] font-bold text-ink uppercase">{b.department}</p>
      <p className={cx('mt-1 text-center text-[26px] leading-tight font-bold', b.status === 'cancelled' ? 'text-ink-2 line-through' : 'text-stt')}>
        {b.room}{b.location ? ` - ${b.location}` : ''}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-brand-100 bg-brand-50/60 py-3 text-center">
          <p className="text-[15px] text-brand-700">Ngày khám</p>
          <p className="text-xl font-bold text-brand-700 tabular">{fmtDate(b.scheduledAt)}</p>
        </div>
        <div className="rounded-2xl border border-brand-100 bg-brand-50/60 py-3 text-center">
          <p className="text-[15px] text-brand-700">Giờ dự kiến</p>
          <p className="text-xl font-bold whitespace-nowrap text-brand-700 tabular">{fmtTime(b.scheduledAt)} - {fmtTime(end)}</p>
        </div>
      </div>
      <div className="mt-4 rounded-2xl border border-line/70 p-4">
        <p className="text-[15px]"><span className="text-ink-2">Họ tên: </span><b className="uppercase">{person?.name}</b></p>
        <div className="mt-1 flex justify-between gap-2 text-[15px]">
          <span><span className="text-ink-2">Giới tính: </span><b>{person?.gender}</b></span>
          <span><span className="text-ink-2">Ngày sinh: </span><b>{person?.dob}</b></span>
        </div>
        <Dashed />
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 space-y-1 text-[15px]">
            <p><span className="text-ink-2">Mã người bệnh: </span><b>{person?.mrn}</b></p>
            <p className="truncate"><span className="text-ink-2">Mã phiếu: </span><b>{b.id.slice(0, 8).toUpperCase()}</b></p>
            <p><span className="text-ink-2">Bác sĩ: </span><b>{b.doctorName}</b></p>
          </div>
          <div className="shrink-0 rounded-xl border border-line p-1.5"><QrCode value={b.id} size={84} /></div>
        </div>
        {b.status === 'upcoming' && <p className="mt-3 text-center text-[15px] font-bold text-bad">Vào ngày khám, vui lòng lấy số trên ứng dụng hoặc đến thẳng phòng khám.</p>}
        {b.note && <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-sm text-ink-2 italic">Ghi chú: {b.note}</p>}
      </div>
      {b.status === 'upcoming' && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="danger" size="md" onClick={onCancel}><Trash2 size={20} aria-hidden="true" />Hủy phiếu khám</Button>
          <Button variant="ghost" size="md" className="bg-brand-50" onClick={onDownload}><Download size={20} aria-hidden="true" />Tải phiếu</Button>
        </div>
      )}
    </article>
  )
}

export default function BookingHistory({
  nav,
  people,
  initialPersonId,
  bookings,
  onCancel,
}: {
  nav: Nav
  people: Person[]
  initialPersonId?: string
  bookings: Booking[]
  onCancel: (b: Booking) => Promise<unknown>
}) {
  const [personId, setPersonId] = useState(initialPersonId ?? people[0]?.id ?? '')
  const [filter, setFilter] = useState<Filter>('upcoming')
  const [confirm, setConfirm] = useState<Booking | null>(null)
  const person = people.find((p) => p.id === personId)
  const mine = bookings.filter((b) => b.personId === personId)
  const list = mine
    .filter((b) => b.status === filter)
    .sort((a, b) => (filter === 'upcoming' ? 1 : -1) * (a.scheduledAt.getTime() - b.scheduledAt.getTime()))

  return (
    <div className="min-h-full">
      <ScreenHeader title="Lịch sử đặt khám" onBack={nav.back} onHome={nav.home} />
      <div className="bg-white">
        <PersonChips people={people} value={personId} onChange={setPersonId} />
        <PillTabs
          tabs={[
            { id: 'upcoming', label: 'Sắp tới', count: mine.filter((b) => b.status === 'upcoming').length },
            { id: 'done', label: 'Đã khám' },
            { id: 'cancelled', label: 'Đã hủy' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>
      <div className="space-y-4 px-4 pt-4 pb-10">
        {list.length === 0 ? (
          <Empty
            icon={CalendarX2}
            title="Không có phiếu khám"
            body={filter === 'upcoming' ? 'Bạn chưa có lịch khám sắp tới.' : 'Chưa có phiếu khám trong mục này.'}
            action={filter === 'upcoming' ? <Button onClick={() => nav.push({ name: 'book' })}>Đặt khám ngay</Button> : undefined}
          />
        ) : (
          list.map((b) => <BookingTicket key={b.id} b={b} person={person} onCancel={() => setConfirm(b)} onDownload={() => nav.soon('Tải phiếu khám')} />)
        )}
      </div>
      <ConfirmDialog
        open={!!confirm}
        action="hủy phiếu khám"
        userName={person?.name ?? ''}
        icon={Trash2}
        tone="danger"
        confirmLabel="Hủy phiếu khám"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) void onCancel(confirm)
          setConfirm(null)
        }}
      >
        Lịch khám {confirm && `${fmtTime(confirm.scheduledAt)} ngày ${fmtDate(confirm.scheduledAt)}`} với BS. {confirm?.doctorName} sẽ bị hủy.
      </ConfirmDialog>
    </div>
  )
}
