import { THEME_ORDER, type Lab, type Person, type Visit } from './data'
import type { AppointmentRecord, PatientRecord, TicketRecord, VisitRecord } from './api'

/* ---------------------------------------------------------------- Types */

/** Trạng thái lượt khám (spec: Chờ khám, Đã gọi, Đang khám, Hoàn thành, Bỏ lượt, Hủy). */
export type TicketStatus = 'WAITING' | 'CALLED' | 'IN_SERVICE' | 'WAITING_CLS' | 'COMPLETED' | 'SKIPPED' | 'CANCELLED'

export type FlowStep = {
  id: string
  label: string
  type: 'CLINICAL' | 'CLS'
  status: 'WAITING' | 'CALLED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED' | 'CANCELLED'
  ticket?: string
  room?: string
  location?: string
  completedAt?: string
  resultAt?: string
}

export type Ticket = {
  id: string
  personId: string
  ticket: string
  ticketNo: number
  status: TicketStatus
  ahead: number
  /** EWT (phút) do Prediction Engine trả về; null khi không đủ dữ liệu. */
  ewt: number | null
  serviceMinutes: number | null
  service: string
  room: string
  location: string
  priorityReason?: 'ELDERLY' | 'PREGNANT' | 'CHILD' | 'STAFF'
  canCancel: boolean
  flow: FlowStep[]
}

export type Booking = {
  id: string
  personId: string
  doctorId: string
  doctorName: string
  specialization: string
  department: string
  room: string
  location: string
  scheduledAt: Date
  note: string
  status: 'upcoming' | 'cancelled' | 'done'
}

/* -------------------------------------------------------------- Helpers */

export const TZ = 'Asia/Ho_Chi_Minh'

export function fmtDate(d: Date) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ }).format(d)
}
export function fmtTime(d: Date) {
  return new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(d)
}
export function fmtWeekday(d: Date) {
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: TZ }).format(d)
}
export function fmtDateTime(d: Date) {
  return `${fmtDate(d)} ${fmtTime(d)}`
}

export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7) return phone
  return `${digits.slice(0, 3)}****${digits.slice(-3)}`
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(-1)[0]?.toUpperCase() ?? ''
}

/** Giờ dự kiến được gọi = hiện tại + EWT. */
export function expectedCallTime(ewt: number | null) {
  if (ewt == null) return null
  return new Date(Date.now() + ewt * 60_000)
}

export function ewtLabel(ewt: number | null) {
  if (ewt == null) return 'Chưa đủ dữ liệu'
  if (ewt <= 0) return 'Sắp đến lượt'
  if (ewt < 60) return `~${ewt} phút`
  const h = Math.floor(ewt / 60)
  const m = ewt % 60
  return m ? `~${h} giờ ${m} phút` : `~${h} giờ`
}

export const STATUS_LABEL: Record<TicketStatus, string> = {
  WAITING: 'Đang chờ khám',
  CALLED: 'Đã gọi – mời vào phòng',
  IN_SERVICE: 'Đang khám',
  WAITING_CLS: 'Chờ kết quả cận lâm sàng',
  COMPLETED: 'Hoàn thành',
  SKIPPED: 'Bỏ lượt',
  CANCELLED: 'Đã hủy',
}

export const PRIORITY_LABEL: Record<NonNullable<Ticket['priorityReason']>, string> = {
  ELDERLY: 'Ưu tiên · Người cao tuổi',
  PREGNANT: 'Ưu tiên · Phụ nữ mang thai',
  CHILD: 'Ưu tiên · Trẻ em',
  STAFF: 'Ưu tiên',
}

/* ------------------------------------------------------------- Mappers */

function dateLabel(value: string | null) {
  if (!value) return 'Chưa cập nhật'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Chưa cập nhật'
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(date)
}

const RELATION: Record<string, string> = { SELF: 'Bản thân' }

export function mapPerson(record: PatientRecord, index: number): Person {
  const birth = record.dob ? new Date(record.dob) : null
  const age = birth && !Number.isNaN(birth.getTime()) ? Math.max(0, new Date().getFullYear() - birth.getUTCFullYear()) : 0
  return {
    id: record.patient_id,
    name: record.full_name,
    shortName: initials(record.full_name),
    relation: RELATION[record.relationship] ?? record.relationship,
    dob: dateLabel(record.dob),
    age,
    gender: record.gender === 'MALE' ? 'Nam' : record.gender === 'FEMALE' ? 'Nữ' : record.gender || '—',
    mrn: record.code,
    bhyt: record.insurance_num || 'Chưa cập nhật',
    cccd: record.national_id || 'Chưa cập nhật',
    phone: record.phone_num || '',
    theme: THEME_ORDER[index % THEME_ORDER.length],
  }
}

export function mapTicket(record: TicketRecord, personId: string): Ticket {
  const match = record.ticket_num.match(/(\d+)$/)
  const waitingCls = record.flow.some((s) => s.type === 'CLS' && s.status !== 'COMPLETED' && s.status !== 'CANCELLED')
  const raw = record.status
  const status: TicketStatus =
    raw === 'IN_SERVICE' ? 'IN_SERVICE'
    : raw === 'CALLED' ? 'CALLED'
    : raw === 'WAITING' ? 'WAITING'
    : raw === 'SKIPPED' ? 'SKIPPED'
    : raw === 'CANCELLED' ? 'CANCELLED'
    : waitingCls ? 'WAITING_CLS'
    : 'COMPLETED'
  return {
    id: record.q_entry_id,
    personId,
    ticket: record.ticket_num,
    ticketNo: match ? Number(match[1]) : 0,
    status,
    ahead: record.people_ahead,
    ewt: status === 'WAITING' ? record.estimated_wait_minutes ?? null : status === 'CALLED' ? 0 : null,
    serviceMinutes: record.estimated_duration_time ?? null,
    service: record.service_name,
    room: record.clinic_name,
    location: record.location || '',
    priorityReason: record.priority_reason ?? undefined,
    canCancel: record.can_cancel,
    flow: record.flow.map((step) => ({
      id: step.id,
      label: step.label,
      type: step.type,
      status: step.status,
      ticket: step.ticket_num ?? undefined,
      room: step.room_name ?? undefined,
      location: step.room_location ?? undefined,
      completedAt: step.completed_at ?? undefined,
      resultAt: step.result_at ?? undefined,
    })),
  }
}

export function mapBooking(record: AppointmentRecord, personId: string): Booking {
  const at = new Date(record.scheduled_at)
  const status = record.status === 'CANCELLED' ? 'cancelled' : record.status === 'COMPLETED' || at.getTime() < Date.now() - 12 * 3600_000 ? 'done' : 'upcoming'
  return {
    id: record.apm_id,
    personId,
    doctorId: record.doctor_id,
    doctorName: record.doctor_name,
    specialization: record.specialization || '',
    department: record.department_name,
    room: record.clinic_name,
    location: record.location || '',
    scheduledAt: at,
    note: record.note || '',
    status,
  }
}

export function mapVisit(record: VisitRecord): Visit {
  const date = new Date(record.visit_at)
  const valid = !Number.isNaN(date.getTime())
  const labs: Lab[] = record.results.map((result) => {
    const category = result.category.toLowerCase()
    const name = result.service_name.toLowerCase()
    const kind: Lab['kind'] =
      category.includes('xray') || /x.quang|chụp/.test(name) ? 'xray'
      : category.includes('ultrasound') || category.includes('imaging') || /siêu âm/.test(name) ? 'ultrasound'
      : category.includes('ecg') || /điện tâm đồ/.test(name) ? 'ecg'
      : category.includes('lab') || /xét nghiệm|máu/.test(name) ? 'blood'
      : 'other'
    return { id: result.id, name: result.service_name, kind, summary: result.summary || 'Đã có kết quả', rows: [], detail: result.detail }
  })
  const iso = valid ? new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(date) : ''
  return {
    id: record.id,
    date: valid ? fmtDate(date) : 'Chưa cập nhật',
    time: valid ? fmtTime(date) : '—',
    iso,
    department: record.clinic_name,
    diagnosis: record.diagnosis_text || record.chief_complaint || record.services.join(', ') || 'Lần khám hoàn tất',
    icd: '',
    doctorId: record.doctor_id,
    doctorName: record.doctor_name,
    doctorTitle: record.specialization || 'Bác sĩ',
    fee: 0,
    symptoms: record.chief_complaint ? [record.chief_complaint] : [],
    conclusion: record.diagnosis_text || '',
    note: record.examination_note || '',
    intakeNote: record.intake_note || undefined,
    labs,
  }
}

/* --------------------------------------------------------- Notifications */

export type AppNotification = {
  id: string
  title: string
  body: string
  at: number
  kind: 'soon' | 'called' | 'queue' | 'booking' | 'result'
  target?: { route: 'queue' | 'appointments' | 'visits'; personId: string }
}

/** Ngưỡng "sắp đến lượt" (NFR17: còn 3 lượt). */
export const NOTIFY_AHEAD = 3

/**
 * Sinh thông báo từ trạng thái hàng đợi (UC11). Mỗi sự kiện có id ổn định,
 * nên chỉ lần đầu xuất hiện mới được ghi nhận thời gian và đẩy lên thiết bị.
 */
export function deriveNotifications(people: Person[], tickets: Ticket[], bookings: Booking[]): Omit<AppNotification, 'at'>[] {
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? ''
  const out: Omit<AppNotification, 'at'>[] = []
  for (const t of tickets) {
    const who = nameOf(t.personId)
    const target = { route: 'queue' as const, personId: t.personId }
    out.push({ id: `${t.id}:joined`, kind: 'queue', title: 'Đã vào hàng đợi', body: `${who} đã có số thứ tự ${t.ticket} tại ${t.room}.`, target })
    if (t.status === 'WAITING' && t.ahead <= NOTIFY_AHEAD)
      out.push({ id: `${t.id}:soon`, kind: 'soon', title: 'Sắp đến lượt khám', body: `${who} (STT ${t.ticket}) còn ${t.ahead} người phía trước tại ${t.room}. Vui lòng di chuyển về khu vực chờ.`, target })
    if (t.status === 'CALLED')
      out.push({ id: `${t.id}:called`, kind: 'called', title: 'Đến lượt khám', body: `Mời ${who} (STT ${t.ticket}) vào ${t.room}${t.location ? ` – ${t.location}` : ''}.`, target })
    if (t.status === 'WAITING_CLS')
      out.push({ id: `${t.id}:cls`, kind: 'queue', title: 'Thực hiện cận lâm sàng', body: `${who} có chỉ định cận lâm sàng. Xem lộ trình khám trong mục Theo dõi lượt khám.`, target })
    for (const s of t.flow)
      if (s.type === 'CLS' && s.resultAt)
        out.push({ id: `${s.id}:result`, kind: 'result', title: 'Đã có kết quả cận lâm sàng', body: `${s.label} của ${who} đã có kết quả. Vui lòng quay lại ${t.room} để bác sĩ đọc kết quả.`, target })
  }
  for (const b of bookings) {
    if (b.status !== 'upcoming') continue
    out.push({
      id: `${b.id}:booked`,
      kind: 'booking',
      title: 'Nhắc lịch khám',
      body: `${nameOf(b.personId)} có lịch khám ${b.department} với BS. ${b.doctorName} lúc ${fmtTime(b.scheduledAt)} ngày ${fmtDate(b.scheduledAt)}.`,
      target: { route: 'appointments', personId: b.personId },
    })
  }
  return out
}
