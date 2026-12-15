import { Hourglass } from 'lucide-react'

export default function UpdatingSoon({ title, usecase, description }: { title: string; usecase?: string; description?: string }) {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-slate-50">
      <header className="flex h-[72px] shrink-0 items-center border-b border-line bg-white px-8">
        <h1 className="text-xl font-bold text-ink">{title}</h1>
        {usecase && <span className="ml-3 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">{usecase}</span>}
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-brand-soft text-brand">
          <Hourglass size={44} strokeWidth={1.8} />
        </span>
        <p className="mt-6 text-xs font-bold tracking-[0.2em] text-brand uppercase">Updating soon</p>
        <h2 className="mt-1 text-2xl font-bold text-ink">Tính năng đang được cập nhật</h2>
        {description && <p className="mt-2 max-w-lg text-[15px] text-muted">{description}</p>}
      </div>
    </main>
  )
}
