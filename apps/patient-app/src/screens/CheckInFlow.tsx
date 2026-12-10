import { useMemo, useState } from 'react'
import { ChevronRight, MapPin, Search, Stethoscope, TriangleAlert } from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import type { CheckInClinic, CheckInService } from '../api'
import { Dashed, Empty, InfoNote, KV, ScreenHeader } from '../kit'
import { fmtDate, type Ticket } from '../model'
import { Button } from '../ui'
import ChooseProfile, { type ProfileHandlers } from './ChooseProfile'

type Step = 'profile' | 'clinic' | 'confirm'

/**
 * Luồng "Lấy số khám": bệnh nhân đã có mặt tại bệnh viện gia nhập hàng đợi
 * phòng khám trong ngày (Queue Engine cấp số + xếp theo luật điều phối 4 cấp).
 */
export default function CheckInFlow({
  nav,
  people,
  initialPersonId,
  clinics,
  tickets,
  onCheckIn,
  ...handlers
}: {
  nav: Nav
  people: Person[]
  initialPersonId?: string
  clinics: CheckInClinic[]
  tickets: Ticket[]
  onCheckIn: (personId: string, clinicId: string, serviceId: string) => Promise<void>
} & ProfileHandlers) {
  const [step, setStep] = useState<Step>(initialPersonId ? 'clinic' : 'profile')
  const [personId, setPersonId] = useState(initialPersonId ?? people[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [choice, setChoice] = useState<{ clinic: CheckInClinic; service: CheckInService } | null>(null)
  const [busy, setBusy] = useState(false)
  const person = people.find((p) => p.id === personId)

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = clinics.filter((c) => !q || `${c.department_name} ${c.clinic_name} ${c.services.map((s) => s.service_name).join(' ')}`.toLowerCase().includes(q))
    const map = new Map<string, CheckInClinic[]>()
    for (const c of filtered) map.set(c.department_name, [...(map.get(c.department_name) ?? []), c])
    return Array.from(map.entries())
  }, [clinics, query])

  const activeHere = (clinicName: string) =>
    tickets.some((t) => t.personId === personId && t.room === clinicName && ['WAITING', 'CALLED', 'IN_SERVICE', 'WAITING_CLS'].includes(t.status))

  if (step === 'profile')
    return (
      <ChooseProfile
        nav={nav}
        title="Lấy số khám"
        people={people}
        value={personId}
        onChange={setPersonId}
        onNext={(id) => { setPersonId(id); setStep('clinic') }}
        handlers={handlers}
      />
    )

  if (step === 'clinic')
    return (
      <div className="min-h-full">
        <ScreenHeader title="Chọn phòng khám" subtitle={person?.name} onBack={() => (initialPersonId ? nav.back() : setStep('profile'))} onHome={nav.home} />
        <div className="sticky top-16 z-20 bg-surface px-4 pt-3 pb-2">
          <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
            <Search size={22} className="text-ink-2" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm nhanh chuyên khoa, phòng khám" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-ink-2/70" />
          </label>
        </div>
        <div className="space-y-5 px-4 pt-2 pb-10">
          {groups.length === 0 && <Empty icon={Stethoscope} title="Không tìm thấy phòng khám" body="Thử từ khóa khác hoặc liên hệ quầy tiếp đón." />}
          {groups.map(([dept, list]) => (
            <section key={dept}>
              <h2 className="px-1 pb-2 text-[15px] font-bold tracking-wide text-ink-2 uppercase">{dept}</h2>
              <div className="space-y-3">
                {list.map((c) =>
                  c.services.map((s) => {
                    const dup = activeHere(c.clinic_name)
                    return (
                      <button
                        key={`${c.clinic_id}-${s.service_type_id}`}
                        type="button"
                        disabled={dup}
                        onClick={() => { setChoice({ clinic: c, service: s }); setStep('confirm') }}
                        className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)] disabled:opacity-60"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-lg font-bold text-ink uppercase">{s.service_name}</span>
                          <span className="mt-0.5 block text-[15px] font-semibold text-stt">{c.clinic_name}</span>
                          {c.location && (
                            <span className="mt-0.5 flex items-center gap-1 text-sm text-ink-2"><MapPin size={15} aria-hidden="true" />{c.location}</span>
                          )}
                          {dup && <span className="mt-1 block text-sm font-semibold text-orange">Đã có số tại phòng này hôm nay</span>}
                        </span>
                        <ChevronRight className="shrink-0 text-ink-2" aria-hidden="true" />
                      </button>
                    )
                  }),
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    )

  return (
    <div className="min-h-full">
      <ScreenHeader title="Xác nhận lấy số" onBack={() => setStep('clinic')} onHome={nav.home} />
      <div className="space-y-4 px-4 pt-4 pb-10">
        <section className="rounded-3xl bg-white p-5 shadow-[0_2px_10px_-4px_rgba(20,40,90,0.12)]">
          <p className="text-center text-xl font-bold text-brand-700">PHIẾU LẤY SỐ</p>
          <p className="mt-1 text-center text-base font-bold text-ink uppercase">{choice?.service.service_name}</p>
          <p className="mt-1 text-center text-2xl font-bold text-stt">{choice?.clinic.clinic_name}</p>
          {choice?.clinic.location && <p className="text-center text-[15px] text-ink-2">{choice.clinic.location}</p>}
          <Dashed />
          <KV k="Họ tên" v={person?.name} strong />
          <KV k="Mã người bệnh" v={person?.mrn} />
          <KV k="Ngày sinh" v={person?.dob} />
          <KV k="Ngày khám" v={fmtDate(new Date())} />
          <KV k="Chuyên khoa" v={choice?.clinic.department_name} />
        </section>
        <InfoNote>
          Số thứ tự được xếp theo quy tắc điều phối của bệnh viện: <b>cấp cứu</b> → <b>bệnh nhân quay lại sau cận lâm sàng</b> (xen kẽ 1:N) →
          <b> đối tượng ưu tiên</b> (người cao tuổi, trẻ em, phụ nữ mang thai) → <b>khám thường</b> theo thứ tự đến.
        </InfoNote>
        <InfoNote tone="warn">
          <TriangleAlert size={16} className="mr-1 inline align-[-2px]" aria-hidden="true" />
          Số thứ tự chỉ có giá trị trong ngày. Nếu vắng mặt khi được gọi, lượt khám sẽ bị đánh dấu <b>bỏ lượt</b>.
        </InfoNote>
        <Button
          disabled={busy || !choice}
          onClick={async () => {
            if (!choice) return
            setBusy(true)
            try {
              await onCheckIn(personId, choice.clinic.clinic_id, choice.service.service_type_id)
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? 'Đang lấy số…' : 'Xác nhận lấy số'}
        </Button>
      </div>
    </div>
  )
}
