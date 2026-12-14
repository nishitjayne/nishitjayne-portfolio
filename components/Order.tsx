'use client'
import { useState, type ReactNode } from 'react'
import { EMAIL } from '@/lib/projects'

const items = ['A website', 'A stock or billing app', 'A tool for my team', 'Something with AI', 'Not sure yet, help me']

export function Order({ barcode }: { barcode: ReactNode }) {
  const [picked, setPicked] = useState<string[]>([])
  const toggle = (x: string) => setPicked((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))
  const wants = items.filter((x) => picked.includes(x)).map((x) => `- ${x}`).join('\n') || '- '
  const body = `Hi Nishit,\n\nI would like:\n${wants}\n\nWhat eats my time right now:\n\n\nMy name and business:\n`
  const href = `mailto:${EMAIL}?subject=${encodeURIComponent('An order from your website')}&body=${encodeURIComponent(body)}`

  return (
    <section className="order" id="order">
      <div className="wrap order-grid">
        <fieldset>
          <legend><h2>What can I get you?</h2></legend>
          {items.map((x) => (
            <label key={x} className="pick">
              <input type="checkbox" checked={picked.includes(x)} onChange={() => toggle(x)} />
              <span>{x}</span>
            </label>
          ))}
        </fieldset>
        <div className="slip">
          <p className="slip-title">Your order</p>
          <ul>
            {items.map((x) => (
              <li key={x} className={picked.includes(x) ? 'on' : undefined}>
                <span>{x}</span>
                <span>{picked.includes(x) ? 1 : 0}</span>
              </li>
            ))}
          </ul>
          <p className="slip-total"><span>Items</span><span>{picked.length}</span></p>
          <p>Price agreed before I start.<br />The code is yours once paid.</p>
          <a className="btn" href={href}>Email this order</a>
          {barcode}
        </div>
      </div>
    </section>
  )
}
