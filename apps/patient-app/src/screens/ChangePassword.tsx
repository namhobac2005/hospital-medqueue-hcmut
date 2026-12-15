import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import type { Nav } from '../App'
import { InfoNote, ScreenHeader } from '../kit'
import { Button } from '../ui'

function PasswordField({ label, value, onChange, autoComplete }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false)
  return (
    <label className="block">
      <span className="text-[15px] font-semibold text-ink">{label}</span>
      <span className="mt-1.5 flex min-h-14 items-center rounded-2xl border-2 border-line bg-white px-4 focus-within:border-brand-700">
        <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className="min-w-0 flex-1 bg-transparent text-[17px] outline-none" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="flex size-10 items-center justify-center text-ink-2">
          {show ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
        </button>
      </span>
    </label>
  )
}

export default function ChangePassword({ nav, onSubmit }: { nav: Nav; onSubmit: (current: string, next: string) => Promise<void> }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const invalid = !current || next.length < 8 || next !== confirm

  return (
    <div className="min-h-full">
      <ScreenHeader title="Thay đổi mật khẩu" onBack={nav.back} onHome={nav.home} />
      <form
        className="space-y-4 px-4 pt-5 pb-10"
        onSubmit={async (e) => {
          e.preventDefault()
          if (invalid) return
          setBusy(true)
          setError('')
          try {
            await onSubmit(current, next)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Không thể đổi mật khẩu')
          } finally {
            setBusy(false)
          }
        }}
      >
        <PasswordField label="Mật khẩu hiện tại" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="Mật khẩu mới" value={next} onChange={setNext} autoComplete="new-password" />
        <PasswordField label="Nhập lại mật khẩu mới" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {next && next.length < 8 && <p className="text-[15px] text-bad">Mật khẩu mới cần tối thiểu 8 ký tự.</p>}
        {confirm && next !== confirm && <p className="text-[15px] text-bad">Mật khẩu nhập lại không khớp.</p>}
        {error && <p role="alert" className="rounded-xl bg-bad-bg px-4 py-3 text-[15px] font-semibold text-bad">{error}</p>}
        <InfoNote>Sau khi đổi mật khẩu, bạn sẽ được đăng xuất khỏi ứng dụng và cần đăng nhập lại.</InfoNote>
        <Button type="submit" disabled={invalid || busy}>{busy ? 'Đang lưu…' : 'Lưu mật khẩu mới'}</Button>
      </form>
    </div>
  )
}
