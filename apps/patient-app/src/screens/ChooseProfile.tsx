import { useState } from 'react'
import { ChevronRight, IdCard, UserPlus, UserRoundPlus } from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import { PersonCard, PersonChips, ScreenHeader } from '../kit'
import AddRelativeSheet, { type NewRelative } from './AddRelativeSheet'

export type ProfileHandlers = {
  onAddProfile: () => Promise<void>
  onRequestOtp: (r: NewRelative) => Promise<{ otp_id: string; masked_phone: string }>
  onVerifyOtp: (otpId: string, code: string) => Promise<void>
}

/** Bước "Chọn hồ sơ" theo UMP: chip hồ sơ + thẻ chi tiết + nút "Thêm mới hồ sơ". */
export default function ChooseProfile({
  nav,
  title,
  people,
  value,
  onChange,
  onNext,
  handlers,
}: {
  nav: Nav
  title: string
  people: Person[]
  value: string
  onChange: (id: string) => void
  onNext: (id: string) => void
  handlers: ProfileHandlers
}) {
  const [chooser, setChooser] = useState(false)
  const [linking, setLinking] = useState(false)

  return (
    <div className="min-h-full">
      <ScreenHeader title={title} onBack={nav.back} onHome={nav.home} />
      <div className="bg-white pb-3">
        <div className="flex items-center justify-between gap-3 px-4 pt-4">
          <h2 className="text-2xl font-medium text-ink">Chọn hồ sơ</h2>
          <button
            type="button"
            onClick={() => setChooser(true)}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-brand-700 px-4 text-base font-semibold text-white shadow-[0_8px_18px_-8px_rgba(0,64,170,0.7)]"
          >
            <UserRoundPlus size={22} aria-hidden="true" /> Thêm mới hồ sơ
          </button>
        </div>
        <PersonChips people={people} value={value} onChange={onChange} />
      </div>
      <div className="space-y-3 px-4 pt-4 pb-8">
        {people.map((p) => (
          <PersonCard key={p.id} person={p} selected={p.id === value} onClick={() => { onChange(p.id); onNext(p.id) }} />
        ))}
        <p className="px-1 pt-2 text-sm text-ink-2">Chạm vào hồ sơ để tiếp tục. Người nhà có thể đăng ký và theo dõi lượt khám thay cho bệnh nhân.</p>
      </div>

      {chooser && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end">
          <button type="button" aria-label="Đóng" tabIndex={-1} onClick={() => setChooser(false)} className="absolute inset-0 animate-fade-in bg-[rgba(10,20,40,0.55)]" />
          <div role="dialog" aria-modal="true" aria-label="Thêm mới hồ sơ" className="relative animate-sheet-up rounded-t-[32px] bg-white px-4 pt-3 pb-6">
            <div className="flex justify-center" aria-hidden="true">
              <span className="h-1.5 w-12 rounded-full bg-line" />
            </div>
            <p className="mt-5 text-center text-lg text-ink-2">Bạn đã từng khám tại</p>
            <p className="text-center text-xl font-bold text-brand-700">bệnh viện chưa?</p>
            <div className="mt-5 space-y-3">
              <button type="button" onClick={() => { setChooser(false); setLinking(true) }} className="flex w-full items-center gap-4 rounded-2xl border border-line/70 bg-surface p-4 text-left">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 shadow"><IdCard size={28} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-brand-700 uppercase">Đã từng khám, liên kết hồ sơ</span>
                  <span className="block text-[15px] text-ink-2">Tìm hồ sơ đã có trong hệ thống (HIS) và xác thực OTP</span>
                </span>
                <ChevronRight className="text-brand-700" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => { setChooser(false); nav.soon('Tạo hồ sơ mới') }} className="flex w-full items-center gap-4 rounded-2xl border border-line/70 bg-surface p-4 text-left">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 shadow"><UserPlus size={28} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-brand-700 uppercase">Chưa từng khám, tạo hồ sơ mới</span>
                  <span className="block text-[15px] text-ink-2">Đăng ký hồ sơ mới cho lần khám đầu tiên</span>
                </span>
                <ChevronRight className="text-brand-700" aria-hidden="true" />
              </button>
            </div>
            <button type="button" onClick={() => setChooser(false)} className="mt-4 min-h-12 w-full text-lg text-ink-2">Đóng</button>
          </div>
        </div>
      )}

      <AddRelativeSheet
        open={linking}
        onClose={() => setLinking(false)}
        onRequestOtp={handlers.onRequestOtp}
        onVerifyOtp={handlers.onVerifyOtp}
        onAdded={async () => {
          await handlers.onAddProfile()
          setLinking(false)
        }}
      />
    </div>
  )
}
