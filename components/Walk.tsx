import type { CSSProperties, ReactNode } from 'react'
import { Follow } from './Follow'

/** A place along the way: where its link lands, and how long it counts as here, in screens of scrolling. */
export type Mark = { id: string; name?: string; at: number; from: number; to: number }

/** A page that is a walk through a 3D set: its length, the places one can jump to, the words, and the line below them. */
export function Walk({ set, length, marks, label, children }: { set: string; length: number; marks: Mark[]; label: string; children: ReactNode }) {
  return (
    <div className="walk" data-set={set} style={{ height: `${(length + 1) * 100}svh` }}>
      {marks.map((m) => <span key={m.id} id={m.id} className="stop" style={{ top: `${m.at * 100}svh` } as CSSProperties} />)}
      {children}
      <nav className="line" aria-label={label}>
        {marks.map((m) => m.name && <a key={m.id} href={`#${m.id}`} data-from={m.from} data-to={m.to}>{m.name}</a>)}
      </nav>
      <Follow length={length} />
    </div>
  )
}

/** Words that stand beside the picture while the visitor is between two points of the way. */
export function Words({ from, to, children }: { from: number; to: number; children: ReactNode }) {
  return <section className="words" data-from={from} data-to={to} data-on={from <= 0 ? '' : undefined}>{children}</section>
}
