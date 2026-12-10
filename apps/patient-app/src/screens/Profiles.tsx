import { useState } from 'react'
import { CalendarDays, IdCard, Phone, ShieldCheck, UserRound, UserRoundPlus, Unlink, VenusAndMars } from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import { GroupTitle, MenuGroup, MenuRow, PersonChips, ScreenHeader } from '../kit'
import { maskPhone } from '../model'
import { Button, ConfirmDialog, QrCode } from '../ui'
import AddRelativeSheet, { type NewRelative } from './AddRelativeSheet'

/** Thông tin cá nhân + hồ sơ người thân (người nhà theo dõi lượt khám). */
export default function Profiles({
  nav,
  people,
  onAdded,
  onRequestOtp,
  onVerifyOtp,
  onUnlink,
}: {
  nav: Nav
  people: Person[]
  onAdded: () => Promise<void>
  onRequestOtp: (r: NewRelative) => Promise<{ otp_id: string; masked_phone: string }>
  onVerifyOtp: (otpId: string, code: string) => Promise<void>
  onUnlink: (id: string) => Promise<void>
}) {
  const [personId, setPersonId] = useState(people[0]?.id ?? '')
  const [adding, setAdding] = useState(false)
  const [unlinking, setUnlinking] = useState(false)
  const person = people.find((p) => p.id === personId) ?? people[0]
  const isSelf = person?.id === people[0]?.id

  return (
    <div className="min-h-full">
      <ScreenHeader title="Hồ sơ người bệnh" onBack={nav.back} onHome={nav.home} />
      <div className="bg-white">
        <PersonChips people={people} value={personId} onChange={setPersonId} />
      </div>
      {person && (
        <div className="px-4 pt-4 pb-10">
          <section className="relative overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#3a8dff,#0052d4)] p-5 text-white shadow-[0_16px_30px_-16px_rgba(0,60,170,0.7)]">
            <span aria-hidden="true" className="absolute -right-12 -bottom-16 size-48 rounded-full bg-white/10" />
            <div className="relative flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold opacity-85">THẺ NGƯỜI BỆNH · {person.relation}</p>
                <p className="mt-1 text-xl font-bold uppercase">{person.name}</p>
                <p className="mt-3 text-sm opacity-85">Mã người bệnh</p>
                <p className="text-2xl font-bold tracking-wide tabular">{person.mrn}</p>
              </div>
              <div className="shrink-0 rounded-xl bg-white p-1.5"><QrCode value={person.mrn} size={86} /></div>
            </div>
          </section>

          <GroupTitle>Thông tin cá nhân</GroupTitle>
          <MenuGroup>
            <MenuRow icon={UserRound} label={person.name} hint="Họ và tên" />
            <MenuRow icon={CalendarDays} label={person.age ? `${person.dob} (${person.age} tuổi)` : person.dob} hint="Ngày sinh" />
            <MenuRow icon={VenusAndMars} label={person.gender} hint="Giới tính" />
            <MenuRow icon={ShieldCheck} label={person.bhyt} hint="Số thẻ BHYT" />
            <MenuRow icon={IdCard} label={person.cccd} hint="Số CCCD" />
            <MenuRow icon={Phone} label={person.phone ? maskPhone(person.phone) : 'Chưa cập nhật'} hint="Số điện thoại" />
          </MenuGroup>
          <p className="px-1 pt-2 text-sm text-ink-2">Thông tin được đồng bộ từ hệ thống HIS của bệnh viện. Liên hệ quầy tiếp đón để cập nhật.</p>

          <div className="mt-6 space-y-3">
            <Button onClick={() => setAdding(true)}><UserRoundPlus size={22} aria-hidden="true" />Liên kết hồ sơ người thân</Button>
            {!isSelf && (
              <Button variant="secondary" onClick={() => setUnlinking(true)}><Unlink size={20} aria-hidden="true" />Hủy liên kết hồ sơ này</Button>
            )}
          </div>
        </div>
      )}

      <AddRelativeSheet
        open={adding}
        onClose={() => setAdding(false)}
        onRequestOtp={onRequestOtp}
        onVerifyOtp={onVerifyOtp}
        onAdded={async () => {
          await onAdded()
          setAdding(false)
        }}
      />
      <ConfirmDialog
        open={unlinking}
        action="hủy liên kết hồ sơ"
        userName={person?.name ?? ''}
        icon={Unlink}
        tone="danger"
        confirmLabel="Hủy liên kết"
        onClose={() => setUnlinking(false)}
        onConfirm={() => {
          setUnlinking(false)
          if (person) void onUnlink(person.id).then(() => setPersonId(people[0]?.id ?? ''))
        }}
      >
        Bạn sẽ không còn theo dõi lượt khám của hồ sơ này.
      </ConfirmDialog>
    </div>
  )
}
