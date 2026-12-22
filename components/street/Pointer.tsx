'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Card } from './Tap'
import { openMail } from '../MailDesk'

type Line = { text: string; x: number; y: number; key: number }

/** The page side of a click in the 3D scene: a label that follows the pointer, speech bubbles, and going places. */
export function Pointer() {
  const router = useRouter()
  const hint = useRef<HTMLDivElement>(null)
  const [line, setLine] = useState<Line | null>(null)
  useEffect(() => {
    let x = 0
    let y = 0
    const place = () => {
      const el = hint.current
      if (!el) return
      // the label sits below right of the pointer, or below left near the right edge, so it never runs off screen
      const left = x + 18 + el.offsetWidth > innerWidth - 12 ? x - 14 - el.offsetWidth : x + 18
      el.style.translate = `${left}px ${Math.min(y + 20, innerHeight - el.offsetHeight - 12)}px`
    }
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; place() }
    let showing: string | null = null
    const show = (label: string | Card | null) => {
      const el = hint.current
      const key = label && (typeof label === 'string' ? label : label.name)
      if (!el || key === showing) return
      showing = key
      if (!label) delete el.dataset.on
      else {
        el.replaceChildren()
        if (typeof label === 'string') { el.textContent = label; delete el.dataset.card }
        else {
          // a stall's card: its colour along the top, name, what it is, the one-line pitch and what a click does
          const part = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text })
          el.append(part('strong', label.name), part('span', label.kind), part('p', label.line), part('em', label.action))
          el.style.setProperty('--trim', label.trim)
          el.dataset.card = ''
        }
        el.dataset.on = ''
        place()
      }
      document.body.style.cursor = label ? 'pointer' : ''
    }
    const onHint = (e: Event) => show((e as CustomEvent<string | Card | null>).detail)
    const onSay = (e: Event) => setLine({ ...(e as CustomEvent<Omit<Line, 'key'>>).detail, key: performance.now() })
    const onGo = (e: Event) => {
      const href = (e as CustomEvent<string>).detail
      show(null)
      if (href.startsWith('/')) router.push(href)
      else if (href.startsWith('mailto:')) openMail(new URL(href).searchParams.get('subject') ?? '')
      else location.href = href
    }
    // the street moves under a still pointer while scrolling, so the label goes until the pointer moves again
    const hide = () => show(null)
    addEventListener('pointermove', move)
    addEventListener('scene:hint', onHint)
    addEventListener('scene:say', onSay)
    addEventListener('scene:go', onGo)
    addEventListener('scroll', hide, { passive: true })
    addEventListener('keydown', hide)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('scene:hint', onHint)
      removeEventListener('scene:say', onSay)
      removeEventListener('scene:go', onGo)
      removeEventListener('scroll', hide)
      removeEventListener('keydown', hide)
      document.body.style.cursor = ''
    }
  }, [router])
  useEffect(() => {
    if (!line) return
    const gone = setTimeout(() => setLine(null), 2600)
    return () => clearTimeout(gone)
  }, [line])
  // keeps the whole bubble on screen, however near the edge the click was
  const left = line ? Math.min(Math.max(line.x, 150), innerWidth - 150) : 0
  const top = line ? Math.max(line.y, 110) : 0
  return (
    <>
      <div ref={hint} className="hint" aria-hidden />
      {line && <div key={line.key} className="bubble" role="status" style={{ left, top }}>{line.text}</div>}
    </>
  )
}
