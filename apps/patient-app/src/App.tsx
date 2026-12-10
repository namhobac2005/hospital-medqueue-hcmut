import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bell, House, Layers, UserRound } from 'lucide-react'
import type { Person, Visit } from './data'
import {
  cancelAppointment,
  cancelTicket,
  changePassword,
  checkIn,
  clearSession,
  createAppointment,
  getAppointments,
  getCheckInOptions,
  getCurrentUser,
  getDoctors,
  getNotificationPreference,
  getTickets,
  getVisits,
  requestGuardianOtp,
  setNotificationPreference,
  unlinkGuardian,
  verifyGuardianOtp,
  type CheckInClinic,
  type DoctorOption,
  type PatientProfile,
} from './api'
import {
  deriveNotifications,
  mapBooking,
  mapPerson,
  mapTicket,
  mapVisit,
  type AppNotification,
  type Booking,
  type Ticket,
} from './model'
import { Toast, cx } from './ui'
import Login from './screens/Login'
import HomeTab from './screens/HomeTab'
import NotificationsTab from './screens/NotificationsTab'
import FeaturesTab from './screens/FeaturesTab'
import AccountTab from './screens/AccountTab'
import CheckInFlow from './screens/CheckInFlow'
import QueueTracking from './screens/QueueTracking'
import BookingFlow, { type BookingDraft } from './screens/BookingFlow'
import BookingHistory from './screens/BookingHistory'
import VisitHistory from './screens/VisitHistory'
import HistoryDetail from './screens/HistoryDetail'
import Profiles from './screens/Profiles'
import ChangePassword from './screens/ChangePassword'
import UpdatingSoon from './screens/UpdatingSoon'
import type { NewRelative } from './screens/AddRelativeSheet'

export type Tab = 'home' | 'notifications' | 'features' | 'account'

export type Route =
  | { name: 'checkin'; personId?: string }
  | { name: 'queue'; personId?: string }
  | { name: 'book' }
  | { name: 'appointments'; personId?: string }
  | { name: 'visits'; personId?: string; mode?: 'visits' | 'results' }
  | { name: 'visit'; personId: string; visitId: string }
  | { name: 'profiles' }
  | { name: 'password' }
  | { name: 'soon'; title: string }

export type Nav = {
  push: (r: Route) => void
  back: () => void
  home: () => void
  soon: (title: string) => void
}

const TABS: { id: Tab; label: string; Icon: typeof House }[] = [
  { id: 'home', label: 'Trang chủ', Icon: House },
  { id: 'notifications', label: 'Thông báo', Icon: Bell },
  { id: 'features', label: 'Chức năng', Icon: Layers },
  { id: 'account', label: 'Cá nhân', Icon: UserRound },
]

/** NFR02: cập nhật trạng thái hàng đợi đến người dùng trong ≤ 5 giây. */
const REFRESH_MS = 5000

type NotifStore = { items: AppNotification[]; read: string[] }
const notifKey = (userId: string) => `sq.notifications.${userId}`
function loadNotifStore(userId: string): NotifStore {
  try {
    const raw = localStorage.getItem(notifKey(userId))
    const parsed = raw ? (JSON.parse(raw) as Partial<NotifStore>) : null
    if (parsed && Array.isArray(parsed.items)) return { items: parsed.items, read: parsed.read ?? [] }
  } catch {
    /* ignore */
  }
  return { items: [], read: [] }
}
function saveNotifStore(userId: string, store: NotifStore) {
  try {
    localStorage.setItem(notifKey(userId), JSON.stringify(store))
  } catch {
    /* ignore */
  }
}

export default function App() {
  const [profile, setProfile] = useState<PatientProfile | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [visits, setVisits] = useState<Record<string, Visit[]>>({})
  const [doctors, setDoctors] = useState<DoctorOption[]>([])
  const [clinics, setClinics] = useState<CheckInClinic[]>([])
  const [loaded, setLoaded] = useState(false)
  const [offline, setOffline] = useState(false)
  const [tab, setTab] = useState<Tab>('home')
  const [stack, setStack] = useState<Route[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [notifStore, setNotifStore] = useState<NotifStore>({ items: [], read: [] })
  const [notifOn, setNotifOn] = useState(true)
  const primed = useRef(false)
  const scroller = useRef<HTMLElement>(null)
  const clearToast = useCallback(() => setToast(null), [])

  const refreshData = useCallback(async (ids: string[]) => {
    const [ticketLists, appointmentLists, visitLists, doctorList, clinicList] = await Promise.all([
      Promise.all(ids.map((id) => getTickets(id))),
      Promise.all(ids.map((id) => getAppointments(id))),
      Promise.all(ids.map((id) => getVisits(id))),
      getDoctors(),
      getCheckInOptions(),
    ])
    setTickets(ids.flatMap((id, i) => ticketLists[i].map((t) => mapTicket(t, id))))
    setBookings(ids.flatMap((id, i) => appointmentLists[i].map((a) => mapBooking(a, id))))
    setVisits(Object.fromEntries(ids.map((id, i) => [id, visitLists[i].map(mapVisit)])))
    setDoctors(doctorList)
    setClinics(clinicList)
    setLoaded(true)
    setOffline(false)
  }, [])

  const acceptProfile = useCallback(
    async (next: PatientProfile) => {
      const mapped = (next.people ?? []).map(mapPerson)
      if (!mapped.length) throw new Error('Tài khoản chưa có hồ sơ bệnh nhân')
      setProfile(next)
      setPeople(mapped)
      setNotifStore(loadNotifStore(next.user_id))
      primed.current = false
      getNotificationPreference()
        .then((p) => setNotifOn(p.queue_notifications))
        .catch(() => undefined)
      try {
        await refreshData(mapped.map((p) => p.id))
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Không thể tải dữ liệu bệnh nhân')
      }
    },
    [refreshData],
  )

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('mode') === 'reset' && params.has('token')) {
      clearSession()
      setCheckingSession(false)
      return
    }
    if (!localStorage.getItem('hospital.patient.token')) {
      setCheckingSession(false)
      return
    }
    getCurrentUser()
      .then(acceptProfile)
      .catch(() => clearSession())
      .finally(() => setCheckingSession(false))
  }, [acceptProfile])

  // Polling realtime; khi mất kết nối vẫn giữ dữ liệu đồng bộ gần nhất (NFR19).
  useEffect(() => {
    if (!profile || !people.length) return
    const ids = people.map((p) => p.id)
    const timer = window.setInterval(() => {
      refreshData(ids).catch(() => setOffline(true))
    }, REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [profile, people, refreshData])

  // UC11: phát sinh thông báo khi sắp đến lượt / được gọi / có kết quả CLS.
  useEffect(() => {
    if (!profile || !loaded) return
    const derived = deriveNotifications(people, tickets, bookings)
    const known = new Set(notifStore.items.map((n) => n.id))
    const fresh = derived.filter((n) => !known.has(n.id))
    if (!fresh.length) {
      primed.current = true
      return
    }
    const now = Date.now()
    const added = fresh.map((n, i) => ({ ...n, at: now - i }))
    const store = { ...notifStore, items: [...added, ...notifStore.items].slice(0, 200) }
    setNotifStore(store)
    saveNotifStore(profile.user_id, store)
    if (primed.current && notifOn) {
      const urgent = fresh.find((n) => n.kind === 'called' || n.kind === 'soon') ?? fresh[0]
      setToast(`${urgent.title}: ${urgent.body}`)
      navigator.vibrate?.(200)
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(urgent.title, { body: urgent.body })
        } catch {
          /* ignore */
        }
      }
    }
    primed.current = true
  }, [profile, loaded, people, tickets, bookings, notifStore, notifOn])

  const notifications = useMemo(() => [...notifStore.items].sort((a, b) => b.at - a.at), [notifStore])
  const unread = notifications.filter((n) => !notifStore.read.includes(n.id)).length

  const markRead = (ids: string[]) => {
    if (!profile) return
    const store = { ...notifStore, read: Array.from(new Set([...notifStore.read, ...ids])) }
    setNotifStore(store)
    saveNotifStore(profile.user_id, store)
  }

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [tab, stack.length, profile])

  const nav: Nav = useMemo(
    () => ({
      push: (r) => setStack((s) => [...s, r]),
      back: () => setStack((s) => s.slice(0, -1)),
      home: () => {
        setStack([])
        setTab('home')
      },
      soon: (title) => setStack((s) => [...s, { name: 'soon', title }]),
    }),
    [],
  )

  const reload = () => refreshData(people.map((p) => p.id))

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn()
      await reload()
      setToast(ok)
      return true
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Thao tác không thành công')
      return false
    }
  }

  const logout = () => {
    clearSession()
    setProfile(null)
    setPeople([])
    setTickets([])
    setBookings([])
    setVisits({})
    setLoaded(false)
    setStack([])
    setTab('home')
  }

  const toggleNotif = async (value: boolean) => {
    setNotifOn(value)
    try {
      await setNotificationPreference(value)
      if (value && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission()
      setToast(value ? 'Đã bật nhận thông báo' : 'Đã tắt nhận thông báo')
    } catch (error) {
      setNotifOn(!value)
      setToast(error instanceof Error ? error.message : 'Không thể lưu cài đặt')
    }
  }

  const handleRequestOtp = (r: NewRelative) =>
    requestGuardianOtp({ full_name: r.name, national_id: r.cccd, insurance_num: r.bhyt, phone_num: r.phone, relationship: r.relation })
  const handleVerifyOtp = async (otpId: string, code: string) => {
    await verifyGuardianOtp(otpId, code)
  }
  const handleRelativeAdded = async () => {
    await acceptProfile(await getCurrentUser())
    setToast('Đã liên kết hồ sơ người thân')
  }

  if (checkingSession) {
    return <div className="grid min-h-screen place-items-center text-ink-2">Đang khôi phục phiên đăng nhập…</div>
  }

  const route = stack[stack.length - 1]
  const account = people[0]

  const renderRoute = (r: Route) => {
    switch (r.name) {
      case 'checkin':
        return (
          <CheckInFlow
            nav={nav}
            people={people}
            initialPersonId={r.personId}
            clinics={clinics}
            tickets={tickets}
            onCheckIn={async (personId, clinicId, serviceId) => {
              const ok = await run(() => checkIn(personId, clinicId, serviceId), 'Lấy số thành công')
              if (ok) setStack((s) => [...s.slice(0, -1), { name: 'queue', personId }])
            }}
            onAddProfile={handleRelativeAdded}
            onRequestOtp={handleRequestOtp}
            onVerifyOtp={handleVerifyOtp}
          />
        )
      case 'queue':
        return (
          <QueueTracking
            nav={nav}
            people={people}
            initialPersonId={r.personId}
            tickets={tickets}
            offline={offline}
            onRefresh={() => reload().catch(() => setOffline(true))}
            onCancel={(t) => run(() => cancelTicket(t.personId, t.id), 'Đã hủy lượt khám')}
          />
        )
      case 'book':
        return (
          <BookingFlow
            nav={nav}
            people={people}
            doctors={doctors}
            onSubmit={async (d: BookingDraft) => {
              await createAppointment(d.personId, { doctor_id: d.doctor.doctor_id, scheduled_at: d.at.toISOString(), note: d.note || undefined })
              await reload()
            }}
            onAddProfile={handleRelativeAdded}
            onRequestOtp={handleRequestOtp}
            onVerifyOtp={handleVerifyOtp}
          />
        )
      case 'appointments':
        return (
          <BookingHistory
            nav={nav}
            people={people}
            initialPersonId={r.personId}
            bookings={bookings}
            onCancel={(b) => run(() => cancelAppointment(b.personId, b.id), 'Đã hủy phiếu khám')}
          />
        )
      case 'visits':
        return <VisitHistory nav={nav} people={people} initialPersonId={r.personId} visits={visits} mode={r.mode ?? 'visits'} />
      case 'visit': {
        const v = visits[r.personId]?.find((x) => x.id === r.visitId)
        return v ? <HistoryDetail visit={v} onBack={nav.back} /> : <UpdatingSoon nav={nav} title="Chi tiết lần khám" />
      }
      case 'profiles':
        return (
          <Profiles
            nav={nav}
            people={people}
            onAdded={handleRelativeAdded}
            onRequestOtp={handleRequestOtp}
            onVerifyOtp={handleVerifyOtp}
            onUnlink={async (id) => {
              await unlinkGuardian(id)
              await acceptProfile(await getCurrentUser())
              setToast('Đã hủy liên kết hồ sơ')
            }}
          />
        )
      case 'password':
        return (
          <ChangePassword
            nav={nav}
            onSubmit={async (current, next) => {
              await changePassword(current, next)
              logout()
              setToast('Đã đổi mật khẩu. Vui lòng đăng nhập lại.')
            }}
          />
        )
      case 'soon':
        return <UpdatingSoon nav={nav} title={r.title} />
    }
  }

  return (
    <div className="min-h-dvh bg-[radial-gradient(80%_60%_at_50%_0%,#dbe8ff_0%,#e9eef8_60%,#e2e8f3_100%)] sm:flex sm:items-center sm:justify-center sm:p-6">
      <div className="relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-surface sm:h-[880px] sm:max-h-[calc(100dvh-48px)] sm:w-[402px] sm:rounded-[48px] sm:border-[10px] sm:border-ink sm:shadow-[0_40px_80px_-30px_rgba(10,30,80,0.55)]">
        <main ref={scroller} className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {!profile || !account ? (
            <Login onLogin={acceptProfile} />
          ) : route ? (
            renderRoute(route)
          ) : tab === 'home' ? (
            <HomeTab nav={nav} account={account} people={people} tickets={tickets} bookings={bookings} unread={unread} onOpenNotifications={() => setTab('notifications')} />
          ) : tab === 'notifications' ? (
            <NotificationsTab
              notifications={notifications}
              read={notifStore.read}
              onRead={markRead}
              onOpen={(n) => {
                markRead([n.id])
                if (n.target) nav.push({ name: n.target.route, personId: n.target.personId })
              }}
            />
          ) : tab === 'features' ? (
            <FeaturesTab nav={nav} />
          ) : (
            <AccountTab nav={nav} account={account} username={profile.username} notifOn={notifOn} onToggleNotif={toggleNotif} onLogout={logout} />
          )}
        </main>
        {profile && !route && (
          <nav aria-label="Điều hướng chính" className="shrink-0 border-t border-line bg-white px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom),10px)] sm:pb-4">
            <ul className="grid grid-cols-4">
              {TABS.map(({ id, label, Icon }) => {
                const active = tab === id
                return (
                  <li key={id}>
                    <button type="button" onClick={() => setTab(id)} aria-current={active ? 'page' : undefined} className="flex min-h-16 w-full flex-col items-center justify-center gap-1">
                      <span className={cx('relative flex h-11 w-14 items-center justify-center rounded-2xl transition-colors', active ? 'bg-brand-50 text-brand-700' : 'text-ink')}>
                        <Icon size={26} strokeWidth={active ? 2.5 : 1.9} fill={active && id !== 'features' ? 'currentColor' : 'none'} aria-hidden="true" />
                        {id === 'notifications' && unread > 0 && (
                          <span className="absolute -top-0.5 right-1 min-w-5 rounded-full bg-bad px-1 text-center text-xs leading-5 font-bold text-white tabular">{unread > 9 ? '9+' : unread}</span>
                        )}
                      </span>
                      <span className={cx('text-[13px] whitespace-nowrap', active ? 'font-bold text-brand-700' : 'font-medium text-ink')}>{label}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>
        )}
        <Toast message={toast} onDone={clearToast} />
      </div>
    </div>
  )
}
