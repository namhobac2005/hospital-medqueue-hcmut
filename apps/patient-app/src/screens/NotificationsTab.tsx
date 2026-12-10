import { useState } from 'react'
import { Bell, BellRing, CalendarClock, CheckCheck, ChevronRight, FlaskConical, Megaphone } from 'lucide-react'
import { SegmentTabs, Empty } from '../kit'
import { fmtDateTime, type AppNotification } from '../model'
import { cx } from '../ui'

const ICON = { soon: BellRing, called: Megaphone, queue: Bell, booking: CalendarClock, result: FlaskConical }

export default function NotificationsTab({
  notifications,
  read,
  onRead,
  onOpen,
}: {
  notifications: AppNotification[]
  read: string[]
  onRead: (ids: string[]) => void
  onOpen: (n: AppNotification) => void
}) {
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const list = tab === 'all' ? notifications : notifications.filter((n) => !read.includes(n.id))

  return (
    <div className="min-h-full pb-8">
      <div className="sticky top-0 z-20 bg-white px-4 pt-5 pb-3">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[28px] font-bold text-ink">Thông báo</h1>
          <button
            type="button"
            onClick={() => onRead(notifications.map((n) => n.id))}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-50 px-4 text-base font-semibold text-brand-700"
          >
            <CheckCheck size={20} aria-hidden="true" /> Đọc tất cả
          </button>
        </div>
        <div className="mt-3">
          <SegmentTabs tabs={[{ id: 'all', label: 'Tất cả' }, { id: 'unread', label: 'Chưa đọc' }]} value={tab} onChange={setTab} />
        </div>
      </div>

      {list.length === 0 ? (
        <Empty icon={Bell} title={tab === 'all' ? 'Chưa có thông báo' : 'Bạn đã đọc hết thông báo'} body="Hệ thống sẽ báo khi bạn sắp đến lượt khám, được gọi vào phòng hoặc có kết quả cận lâm sàng." />
      ) : (
        <ul className="space-y-3 px-4 pt-3">
          {list.map((n) => {
            const Icon = ICON[n.kind]
            const unread = !read.includes(n.id)
            return (
              <li key={n.id}>
                <button type="button" onClick={() => onOpen(n)} className="flex w-full gap-3.5 rounded-2xl bg-white p-4 text-left shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
                  <span className={cx('relative flex size-12 shrink-0 items-center justify-center rounded-full', n.kind === 'called' ? 'bg-stt-bg text-stt' : n.kind === 'soon' ? 'bg-warn-bg text-orange' : 'bg-surface text-ink-2')}>
                    <Icon size={24} aria-hidden="true" />
                    {unread && <span className="absolute top-0 right-0 size-3 rounded-full border-2 border-white bg-bad" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block text-[17px] text-ink', unread ? 'font-bold' : 'font-semibold')}>{n.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[15px] text-ink-2">{n.body}</span>
                    <span className="mt-1.5 block text-sm text-ink-2/80 tabular">{fmtDateTime(new Date(n.at))}</span>
                  </span>
                  <ChevronRight size={20} className="mt-1 shrink-0 text-ink-2/70" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
