'use client'
import { useState, type CSSProperties } from 'react'

const steps = [
  ['Lines', 'Every shop is boxes, tubes and curves, written in code.'],
  ['Paint', 'Each piece gets one colour and a material, like plaster or teak.'],
  ['Light', 'Then the lamps go on. This is their light alone, before any colour.'],
  ['Street', 'Colour times light, plus the sky, the haze and a wet road.'],
]

/** One view of the street in four layers. The slider wipes each one over the last. */
export function Layers() {
  const [at, setAt] = useState(1.5)
  const [glide, setGlide] = useState(false)
  return (
    <div className="layers" data-glide={glide || undefined} style={{ '--at': at } as CSSProperties}>
      <div className="layer-stack">
        {steps.map(([name, say], i) => <img key={name} src={`/how/${i + 1}.webp`} alt={say} width={2000} height={860} style={{ '--i': i } as CSSProperties} fetchPriority={i === 1 || i === 2 ? 'high' : 'auto'} />)}
      </div>
      <input type="range" min={0} max={3} step={0.01} value={at} aria-label="From lines to the finished street" aria-valuetext={steps[Math.round(at)][0]} onChange={(e) => { setGlide(false); setAt(+e.target.value) }} />
      <ol>
        {steps.map(([name, say], i) => <li key={name}><button type="button" aria-pressed={Math.round(at) === i} onClick={() => { setGlide(true); setAt(i) }}>{name}</button><p>{say}</p></li>)}
      </ol>
    </div>
  )
}
