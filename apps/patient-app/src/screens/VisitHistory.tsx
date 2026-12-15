import { useState } from 'react'
import { CalendarDays, ChevronRight, FileText, FlaskConical, Pill, Stethoscope } from 'lucide-react'
import type { Nav } from '../App'
import type { Person, Visit } from '../data'
import { Empty, PersonChips, PillTabs, ScreenHeader } from '../kit'

type Doc = 'visits' | 'results' | 'prescriptions' | 'receipts'

const isoOffset = (days: number) => {
  const d = new Date(Date.now() + days * 86400_000)
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(d)
}

/** Lịch sử khám & Kết quả cận lâm sàng — bố cục UMP: khoảng ngày + tab loại chứng từ. */
export default function VisitHistory({
  nav,
  people,
  initialPersonId,
  visits,
  mode,
}: {
  nav: Nav
  people: Person[]
  initialPersonId?: string
  visits: Record<string, Visit[]>
  mode: 'visits' | 'results'
}) {
  const [personId, setPersonId] = useState(initialPersonId ?? people[0]?.id ?? '')
  const [doc, setDoc] = useState<Doc>(mode)
  const [from, setFrom] = useState(isoOffset(-365))
  const [to, setTo] = useState(isoOffset(0))
  const person = people.find((p) => p.id === personId)
  const list = (visits[personId] ?? []).filter((v) => !v.iso || (v.iso >= from && v.iso <= to))
  const results = list.flatMap((v) => v.labs.map((lab) => ({ lab, visit: v })))

  return (
    <div className="min-h-full">
      <ScreenHeader title={person?.name.toUpperCase() ?? 'Lịch sử khám'} subtitle={person ? `(${person.mrn})` : undefined} center onBack={nav.back} />
      <div className="bg-white">
        <PersonChips people={people} value={personId} onChange={setPersonId} />
      </div>
      <div className="px-4 pt-3">
        <div className="grid grid-cols-2 divide-x divide-line rounded-2xl bg-white shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
          {[
            { label: 'Từ ngày', value: from, set: setFrom },
            { label: 'Đến ngày', value: to, set: setTo },
          ].map((f) => (
            <label key={f.label} className="flex items-center gap-2 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-ink-2">{f.label}</span>
                <input type="date" value={f.value} max={isoOffset(0)} onChange={(e) => f.set(e.target.value)} className="w-full bg-transparent text-[16px] font-medium text-ink outline-none" />
              </span>
              <CalendarDays size={22} className="shrink-0 text-brand-700" aria-hidden="true" />
            </label>
          ))}
        </div>
      </div>
      <div className="mt-2 bg-white">
        <PillTabs
          tabs={[
            { id: 'visits', label: 'Lần khám' },
            { id: 'results', label: 'Kết quả CLS' },
            { id: 'prescriptions', label: 'Đơn thuốc' },
            { id: 'receipts', label: 'Biên lai viện phí' },
          ]}
          value={doc}
          onChange={(d) => {
            if (d === 'prescriptions') return nav.soon('Đơn thuốc')
            if (d === 'receipts') return nav.soon('Biên lai viện phí')
            setDoc(d)
          }}
        />
      </div>

      <div className="space-y-3 px-4 pt-4 pb-10">
        {doc === 'visits' &&
          (list.length === 0 ? (
            <Empty icon={Stethoscope} title="Chưa có lần khám" body="Không có lần khám nào trong khoảng thời gian đã chọn." />
          ) : (
            list.map((v) => (
              <article key={v.id} className="rounded-3xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
                <h2 className="flex items-center gap-3 text-[17px] font-bold text-ink">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"><FileText size={20} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1 truncate">{v.diagnosis}</span>
                </h2>
                <dl className="mt-3 space-y-2 text-[15px]">
                  <div className="flex gap-3"><dt className="w-28 shrink-0 text-ink-2">Phòng khám</dt><dd className="uppercase">{v.department}</dd></div>
                  <div className="flex gap-3"><dt className="w-28 shrink-0 text-ink-2">Bác sĩ</dt><dd>{v.doctorName}</dd></div>
                  {v.labs.length > 0 && <div className="flex gap-3"><dt className="w-28 shrink-0 text-ink-2">Cận lâm sàng</dt><dd>{v.labs.length} kết quả</dd></div>}
                </dl>
                <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
                  <span className="flex items-center gap-1.5 text-[15px] text-ink-2 tabular"><CalendarDays size={17} aria-hidden="true" />{v.date}</span>
                  <button type="button" onClick={() => nav.push({ name: 'visit', personId, visitId: v.id })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-orange px-4 text-[15px] font-bold text-white">
                    Xem chi tiết <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))
          ))}

        {doc === 'results' &&
          (results.length === 0 ? (
            <Empty icon={FlaskConical} title="Chưa có kết quả cận lâm sàng" body="Kết quả xét nghiệm, chẩn đoán hình ảnh sẽ hiển thị tại đây khi có." />
          ) : (
            results.map(({ lab, visit }) => (
              <article key={lab.id} className="rounded-3xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
                <h2 className="flex items-center gap-3 text-[17px] font-bold text-ink">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sky"><Pill size={20} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">{lab.name}</span>
                </h2>
                <p className="mt-2 text-[15px] text-ink">{lab.summary}</p>
                <dl className="mt-2 space-y-1 text-[15px]">
                  <div className="flex gap-3"><dt className="w-28 shrink-0 text-ink-2">Chỉ định bởi</dt><dd>BS. {visit.doctorName}</dd></div>
                  <div className="flex gap-3"><dt className="w-28 shrink-0 text-ink-2">Phòng khám</dt><dd className="uppercase">{visit.department}</dd></div>
                </dl>
                <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
                  <span className="flex items-center gap-1.5 text-[15px] text-ink-2 tabular"><CalendarDays size={17} aria-hidden="true" />{visit.date}</span>
                  <button type="button" onClick={() => nav.push({ name: 'visit', personId, visitId: visit.id })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-orange px-4 text-[15px] font-bold text-white">
                    Xem kết quả <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))
          ))}
      </div>
    </div>
  )
}
