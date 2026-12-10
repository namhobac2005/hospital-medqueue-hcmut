import { Bell, FileText, KeyRound, LockKeyhole, LogOut, UserRound, UsersRound } from 'lucide-react'
import type { Nav } from '../App'
import type { Person } from '../data'
import { GroupTitle, MenuGroup, MenuRow, Switch } from '../kit'
import { maskPhone } from '../model'
import { HospitalMark } from '../ui'

export default function AccountTab({
  nav,
  account,
  username,
  notifOn,
  onToggleNotif,
  onLogout,
}: {
  nav: Nav
  account: Person
  username: string | null
  notifOn: boolean
  onToggleNotif: (v: boolean) => void
  onLogout: () => void
}) {
  return (
    <div className="pb-10">
      <section className="relative overflow-hidden rounded-b-[36px] bg-[linear-gradient(135deg,#3a8dff,#0052d4)] px-6 pt-10 pb-8 text-center text-white">
        <span aria-hidden="true" className="absolute -top-20 -left-20 size-64 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute -right-16 -bottom-24 size-56 rounded-full bg-white/10" />
        <div className="relative mx-auto flex size-28 items-center justify-center rounded-full border-4 border-white/80 bg-white shadow-lg">
          <HospitalMark size={64} />
        </div>
        <p className="relative mt-4 text-xl font-bold">{account.name}</p>
        <p className="relative mt-1 text-lg opacity-90 tabular">{account.phone ? maskPhone(account.phone) : username}</p>
      </section>

      <div className="px-4">
        <GroupTitle>Tài khoản</GroupTitle>
        <MenuGroup>
          <MenuRow icon={UserRound} label="Thông tin cá nhân" onClick={() => nav.push({ name: 'profiles' })} />
          <MenuRow icon={UsersRound} label="Hồ sơ người thân" hint="Người nhà theo dõi lượt khám của bệnh nhân" onClick={() => nav.push({ name: 'profiles' })} />
          <MenuRow icon={KeyRound} label="Thay đổi mật khẩu" onClick={() => nav.push({ name: 'password' })} />
          <MenuRow icon={LockKeyhole} label="Passcode" onClick={() => nav.soon('Passcode')} />
        </MenuGroup>

        <GroupTitle>Cài đặt</GroupTitle>
        <MenuGroup>
          <MenuRow
            icon={Bell}
            label="Nhận thông báo"
            hint="Báo khi còn 3 lượt và khi được gọi vào khám"
            right={<Switch checked={notifOn} onChange={onToggleNotif} label="Nhận thông báo" />}
          />
        </MenuGroup>

        <GroupTitle>Thông tin pháp lý</GroupTitle>
        <MenuGroup>
          <MenuRow icon={FileText} label="Điều khoản dịch vụ" onClick={() => nav.soon('Điều khoản dịch vụ')} />
          <MenuRow icon={FileText} label="Chính sách bảo mật" onClick={() => nav.soon('Chính sách bảo mật')} />
          <MenuRow icon={FileText} label="Quy định sử dụng" onClick={() => nav.soon('Quy định sử dụng')} />
        </MenuGroup>

        <div className="mt-6">
          <MenuGroup>
            <MenuRow icon={LogOut} label="Đăng xuất" danger onClick={onLogout} />
          </MenuGroup>
        </div>
        <p className="mt-6 text-center text-sm text-ink-2">Smart Queue · Phiên bản 2.0</p>
      </div>
    </div>
  )
}
