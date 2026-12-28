'use client'
import { useEffect, useRef, useState } from 'react'
import { EMAIL } from '@/lib/me'

/** Opens the mail box from anywhere: the 3D scene uses this, links to mailto: are caught on their own. */
export const openMail = (subject = '') => dispatchEvent(new CustomEvent('mail:open', { detail: subject }))

/**
 * Every email link on the site opens this instead of a mail app, because plenty of computers have no mail app set up
 * and a mailto: link then does nothing at all. From here: Gmail in the browser, the mail app, or the address copied.
 */
export function MailDesk() {
  const box = useRef<HTMLDialogElement>(null)
  const [subject, setSubject] = useState('')
  const [copied, setCopied] = useState(false)
  const address = useRef<HTMLOutputElement>(null)
  useEffect(() => {
    const open = (s: string) => {
      setSubject(s)
      setCopied(false)
      if (!box.current?.open) box.current?.showModal()
    }
    const click = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="mailto:"]')
      if (!a || a.dataset.direct !== undefined || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      open(new URL(a.href).searchParams.get('subject') ?? '')
    }
    const fromScene = (e: Event) => open((e as CustomEvent<string>).detail)
    addEventListener('click', click)
    addEventListener('mail:open', fromScene)
    return () => { removeEventListener('click', click); removeEventListener('mail:open', fromScene) }
  }, [])
  const plot = /plot/i.test(subject)
  const q = subject ? `&su=${encodeURIComponent(subject)}` : ''
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(setCopied, 2000, false) // a second press shows that it worked, too
    } catch { getSelection()?.selectAllChildren(address.current!) } // the browser does not let us: marked, it takes one more key
  }
  return (
    <dialog ref={box} className="desk" aria-labelledby="desk-title" onClick={(e) => { if (e.target === box.current) box.current?.close() }}>
      <div className="desk-body">
        <h2 id="desk-title">{plot ? 'The plot is yours.' : 'Let’s talk.'}</h2>
        <p>{plot ? 'Tell me what eats your time every week, and I will tell you what I would build.' : 'Open to full-time roles and freelance projects.'}</p>
        <output ref={address} className="address">{EMAIL}</output>
        <div className="desk-ways">
          <a className="btn" href={`https://mail.google.com/mail/?view=cm&fs=1&to=${EMAIL}${q}`} target="_blank" rel="noreferrer" autoFocus>Write in Gmail</a>
          <button type="button" className="btn quiet" onClick={copy} aria-live="polite">{copied ? 'Copied' : 'Copy address'}</button>
          <a className="btn quiet" href={`mailto:${EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`} data-direct>Email app</a>
        </div>
        <button type="button" className="desk-close" onClick={() => box.current?.close()}>Close</button>
      </div>
    </dialog>
  )
}
