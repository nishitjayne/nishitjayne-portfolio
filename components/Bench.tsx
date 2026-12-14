'use client'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { projects } from '@/lib/projects'

const Printer = dynamic(() => import('./Printer'), { ssr: false })

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

export function Bench() {
  const stage = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [mode, setMode] = useState<'wait' | '3d' | 'flat'>('wait')
  const [still, setStill] = useState(false)
  const [paused, setPaused] = useState(false)
  const project = projects[i]
  const next = () => setI((n) => (n + 1) % projects.length)

  useEffect(() => {
    setStill(matchMedia('(prefers-reduced-motion: reduce)').matches)
    // the tag is drawn on a canvas, so its fonts have to be ready first
    document.fonts.ready.then(() => setMode(hasWebGL() ? '3d' : 'flat'))
    const seen = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting))
    if (stage.current) seen.observe(stage.current)
    return () => seen.disconnect()
  }, [])

  const flat = (
    <div className="flat-tag">
      <p className="mono">{project.kind}</p>
      <p className="flat-name">{project.name}</p>
      <p>{project.line}</p>
      <p className="mono">{project.code}</p>
    </div>
  )

  return (
    <section className="hero wrap">
      <div className="hero-copy">
        <h1>I build tools that small shops actually use.</h1>
        <p className="lead">I&rsquo;m Nishit, a full-stack developer in Mumbai. My printer will show you my work.</p>
        <div className="actions">
          <button className="btn" onClick={next}>Print another</button>
          <Link className="btn ghost" href={`/work/${project.slug}`} aria-label={`Open this one: ${project.name}`}>Open this one</Link>
        </div>
      </div>
      <div className="stage" ref={stage}>
        {mode === '3d' && (
          <Guard fallback={flat}>
            <Printer project={project} still={still} paused={paused} onPrint={next} />
          </Guard>
        )}
        {mode === 'flat' && flat}
        <p className="sr" aria-live="polite">Printed: {project.name}. {project.line}</p>
      </div>
    </section>
  )
}
