'use client'
import { useRef, useState, type CSSProperties } from 'react'

/**
 * The real website inside the screen on the merry-go-round. It loads only when asked for, over the film, which stays to
 * be seen until the real one is there. While it is open the ride stands still (see `tick` in stage.ts).
 */
export function Live({ slug, name, href, wall }: { slug: string; name: string; href: string; wall: string }) {
  const box = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [here, setHere] = useState(false)
  return (
    <>
      <a className="btn" href={href} target="_blank" rel="noopener" id={`live-${slug}`} aria-label={`Scroll it live: ${name}`} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); setHere(false); setOpen(true); box.current?.showModal() }}>Scroll it live</a>
      <dialog ref={box} className="live" aria-label={`${name}, the real website`} style={{ '--wall': wall } as CSSProperties} onClose={() => setOpen(false)} onClick={(e) => { if (e.target === box.current) box.current?.close() }}>
        <div className="live-bar">
          <b role="status">{here ? `${name}, live` : `${name} is on its way`}</b>
          <a className="btn quiet" href={href} target="_blank" rel="noopener">New tab</a>
          <button type="button" className="btn" onClick={() => box.current?.close()}>Close</button>
        </div>
        <div className="live-screen">{open && <iframe src={href} title={`${name}, the real website`} onLoad={() => setHere(true)} sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" allow="fullscreen" />}</div>
      </dialog>
    </>
  )
}
