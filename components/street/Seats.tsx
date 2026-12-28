'use client'
import { useEffect, useRef, useState } from 'react'
import { games, seat } from './stops'

/** Takes the visitor upstairs, to the first screen. */
export const Play = () => <button className="btn quiet play" onClick={() => seat(0)}>Play a round</button>

/** While somebody plays: the three games and the way back, in the place of the line. Escape and walking on are ways back too. */
export function Seats() {
  const [at, setAt] = useState(-1)
  const bar = useRef<HTMLDivElement>(null)
  const down = at >= 0
  useEffect(() => {
    const hear = (e: Event) => setAt((e as CustomEvent<number>).detail)
    addEventListener('seat', hear)
    return () => { removeEventListener('seat', hear); seat(-1) }
  }, [])
  useEffect(() => {
    if (!down) return
    const [html, from, by] = [document.documentElement, scrollY, document.activeElement as HTMLElement | null]
    html.dataset.play = ''
    if (by?.matches('.play')) bar.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus()
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') seat(-1) }
    const walk = () => { if (Math.abs(scrollY - from) > 40) seat(-1) }
    addEventListener('keydown', key)
    addEventListener('scroll', walk)
    return () => {
      const inside = bar.current?.contains(document.activeElement)
      delete html.dataset.play
      if (inside) by?.focus({ preventScroll: true })
      removeEventListener('keydown', key)
      removeEventListener('scroll', walk)
    }
  }, [down])
  return (
    <div ref={bar} className="seats" role="group" aria-label="The games upstairs">
      {games.map((name, i) => <button key={name} className="btn quiet" aria-pressed={i === at} onClick={() => seat(i)}>{name}</button>)}
      <button className="btn" onClick={() => seat(-1)}>Back to the street</button>
    </div>
  )
}
