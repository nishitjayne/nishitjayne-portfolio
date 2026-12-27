'use client'
import { useEffect, useRef, useState } from 'react'
import { EMAIL } from '@/lib/me'

/** The visitor writes a name, and the painter puts it on the board of the free plot. A link can bring the name along: /?shop=Name#start */
export function Plot({ button }: { button: string }) {
  const [name, setName] = useState('')
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => { const asked = new URLSearchParams(location.search).get('shop'); if (asked) setName(asked.slice(0, 28)) }, [])
  const write = (text: string) => { setName(text); dispatchEvent(new CustomEvent('shop:name', { detail: text })) }
  const about = name.trim() ? `A shop for ${name.trim()}` : 'Claiming the plot'
  return (
    <form className="plot" onSubmit={(e) => { e.preventDefault(); box.current?.blur() }}>
      <label htmlFor="shop">Your shop&rsquo;s name</label>
      <input id="shop" ref={box} value={name} maxLength={28} autoComplete="organization" enterKeyHint="done" onChange={(e) => write(e.target.value)} />
      <a className="btn" href={`mailto:${EMAIL}?subject=${encodeURIComponent(about)}`}>{button}</a>
    </form>
  )
}
