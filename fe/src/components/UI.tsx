import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { Icon } from './Icon'

export function Button({ className = '', type = 'button', variant = 'solid', ...props }: ComponentProps<'button'> & { variant?: 'solid' | 'outline' }) {
  return <button type={type} className={`spa-button ${variant === 'outline' ? 'spa-outline' : ''} ${className}`} {...props} />
}

export function Card({ className = '', ...props }: ComponentProps<'article'>) {
  return <article className={'spa-card ' + className} {...props} />
}

export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return <label className="grid min-w-0 gap-2 text-sm font-medium">{label}<input className="spa-field" {...props} /></label>
}

export function Steps({ labels, current }: { labels: string[]; current: number }) {
  return <ol className="mx-auto my-6 grid max-w-4xl list-none gap-1 px-3" style={{ gridTemplateColumns: `repeat(${labels.length},minmax(0,1fr))` }}>
    {labels.map((label, index) => (
      <li key={label} aria-current={index === current ? 'step' : undefined}
        className="flex flex-col items-center gap-2 text-center text-[11px] leading-snug md:text-sm">
        <span className={`grid size-8 place-items-center rounded-full font-medium ${index <= current ? 'bg-petal text-white' : 'bg-leaf text-ink'}`}>{index < current ? '✓' : index + 1}</span>
        {label}
      </li>
    ))}
  </ol>
}

type OverlayProps = { title: string; children: ReactNode; close: () => void; drawer?: boolean }
export function Overlay({ title, children, close, drawer = false }: OverlayProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog aria-label={title} className={drawer ? 'spa-dialog spa-drawer' : 'spa-dialog'} ref={ref}
      onCancel={close} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="min-h-full p-5 sm:p-7">
        <header className="mb-5 flex items-center justify-between gap-4">
          <h2 className="m-0 font-display text-3xl font-semibold">{title}</h2>
          <button className="spa-icon" type="button" aria-label={document.documentElement.lang === 'en' ? 'Close' : 'Đóng'} onClick={close}><Icon name="close" size={18}/></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
