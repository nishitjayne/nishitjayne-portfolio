'use client'
import { useEffect, useRef } from 'react'
import { glide } from './scene/glide'

/** Lights up the words that belong to where the visitor stands. Everything beside it with a `data-from` takes part. */
export function Follow({ length }: { length: number }) {
  const here = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const parts = [...here.current!.parentElement!.querySelectorAll<HTMLElement>('[data-from]')].map((el) => ({ el, from: +el.dataset.from!, to: +el.dataset.to!, on: el.hasAttribute('data-on') }))
    const marks = [...here.current!.parentElement!.querySelectorAll<HTMLElement>('.stop')]
    let raf = 0
    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const at = glide(now) * length
      for (const p of parts) {
        const on = at >= p.from && at <= p.to
        if (on === p.on) continue
        p.on = on
        p.el.toggleAttribute('data-on', on)
      }
    }
    raf = requestAnimationFrame(step)
    const go = (way: number) => (way > 0 ? marks.find((m) => m.offsetTop > scrollY + 20) : marks.findLast((m) => m.offsetTop < scrollY - 20))?.scrollIntoView()
    // the arrow keys walk from stop to stop, and so does a swipe to the side
    const key = (e: KeyboardEvent) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (way && !e.altKey && !e.ctrlKey && !e.metaKey && !(e.target as Element).closest?.('input, dialog')) go(way)
    }
    let start = [0, 0]
    const down = (e: PointerEvent) => { start = [e.clientX, e.clientY] }
    const up = (e: PointerEvent) => {
      const [x, y] = [e.clientX - start[0], e.clientY - start[1]]
      if (e.pointerType === 'touch' && Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 2) go(-x)
    }
    const heard = { keydown: key, pointerdown: down, pointerup: up }
    for (const [name, f] of Object.entries(heard)) addEventListener(name, f as EventListener)
    return () => { cancelAnimationFrame(raf); for (const [name, f] of Object.entries(heard)) removeEventListener(name, f as EventListener) }
  }, [length])
  return <span ref={here} hidden />
}
