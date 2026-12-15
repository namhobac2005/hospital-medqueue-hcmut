import {
  BookOpenText,
  CalendarDays,
  ClipboardCheck,
  FileSignature,
  FlaskConical,
  History,
  PhoneCall,
  Syringe,
  Ticket,
  Timer,
  UsersRound,
} from 'lucide-react'
import type { Nav } from '../App'
import { GroupTitle, MenuGroup, MenuRow } from '../kit'

export default function FeaturesTab({ nav }: { nav: Nav }) {
  return (
    <div className="px-4 pt-2 pb-10">
      <h1 className="px-1 pt-4 text-[28px] font-bold text-ink">Chức năng</h1>

      <GroupTitle>Hàng đợi khám bệnh</GroupTitle>
      <MenuGroup>
        <MenuRow icon={Ticket} label="Lấy số khám" hint="Gia nhập hàng đợi phòng khám hôm nay" onClick={() => nav.push({ name: 'checkin' })} />
        <MenuRow icon={Timer} label="Theo dõi lượt khám" hint="Số thứ tự, số người phía trước, thời gian chờ" onClick={() => nav.push({ name: 'queue' })} />
      </MenuGroup>

      <GroupTitle>Tiện ích chính</GroupTitle>
      <MenuGroup>
        <MenuRow icon={CalendarDays} label="Lịch khám bệnh" onClick={() => nav.push({ name: 'appointments' })} />
        <MenuRow icon={History} label="Lịch sử khám" onClick={() => nav.push({ name: 'visits' })} />
        <MenuRow icon={FlaskConical} label="Kết quả cận lâm sàng" onClick={() => nav.push({ name: 'visits', mode: 'results' })} />
        <MenuRow icon={UsersRound} label="Hồ sơ người bệnh" onClick={() => nav.push({ name: 'profiles' })} />
        <MenuRow icon={ClipboardCheck} label="Khảo sát" onClick={() => nav.soon('Khảo sát')} />
        <MenuRow icon={Syringe} label="Giấy chứng nhận tiêm ngừa" onClick={() => nav.soon('Giấy chứng nhận tiêm ngừa')} />
        <MenuRow icon={FileSignature} label="Văn bản chữ ký số" onClick={() => nav.soon('Văn bản chữ ký số')} />
      </MenuGroup>

      <GroupTitle>Hỗ trợ &amp; Liên hệ</GroupTitle>
      <MenuGroup>
        <MenuRow icon={BookOpenText} label="Hướng dẫn sử dụng" onClick={() => nav.soon('Hướng dẫn sử dụng')} />
        <MenuRow icon={PhoneCall} label="Liên hệ" onClick={() => nav.soon('Liên hệ')} />
      </MenuGroup>
    </div>
  )
}
