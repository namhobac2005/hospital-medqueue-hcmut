import { Hourglass } from 'lucide-react'
import type { Nav } from '../App'
import { ScreenHeader } from '../kit'
import { Button } from '../ui'

export default function UpdatingSoon({ nav, title }: { nav: Nav; title: string }) {
  return (
    <div className="flex min-h-full flex-col bg-white">
      <ScreenHeader title={title} onBack={nav.back} onHome={nav.home} />
      <div className="flex flex-1 flex-col items-center justify-center px-8 pb-16 text-center">
        <span className="relative flex size-28 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-brand-100 opacity-40" />
          <Hourglass size={52} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <p className="mt-6 text-sm font-bold tracking-[0.18em] text-brand-700 uppercase">Updating soon</p>
        <h2 className="mt-1 text-2xl font-bold text-ink">Tính năng đang được cập nhật</h2>
        <p className="mt-2 text-base text-ink-2">
          Chức năng <b>{title}</b> sẽ sớm có mặt trong phiên bản tiếp theo. Cảm ơn bạn đã kiên nhẫn chờ đợi.
        </p>
        <div className="mt-8 w-full max-w-xs">
          <Button onClick={nav.home}>Về trang chủ</Button>
        </div>
      </div>
    </div>
  )
}
