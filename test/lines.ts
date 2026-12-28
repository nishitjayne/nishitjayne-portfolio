/** Runs inside a page and names words that run into each other: a space at the edge of a part of a row is not kept, and "Back to the ride" read "Backto the ride". */
export function glued(): string[] {
  const bad: string[] = []
  /** the box of the first letter of a part, or of its last one */
  const letter = (part: Node, last: boolean) => {
    const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT)
    const texts = part.nodeType === Node.TEXT_NODE ? [part] : []
    while (walk.nextNode()) texts.push(walk.currentNode)
    const text = texts.filter((t) => t.textContent!.trim()).at(last ? -1 : 0)!
    const at = last ? text.textContent!.trimEnd().length - 1 : text.textContent!.search(/\S/)
    const r = document.createRange()
    r.setStart(text, at)
    r.setEnd(text, at + 1)
    return r.getBoundingClientRect()
  }
  for (const e of document.querySelectorAll('body *')) {
    if (!/flex|grid/.test(getComputedStyle(e).display)) continue
    const parts = [...e.childNodes].filter((n) => n.textContent!.trim())
    parts.slice(1).forEach((b, i) => {
      const a = parts[i]
      if (!/\s$/.test(a.textContent!) && !/^\s/.test(b.textContent!)) return
      const [r, s] = [letter(a, true), letter(b, false)]
      if (r.width && s.width && Math.abs(r.top - s.top) < 4 && s.left >= r.left && s.left - r.right < 2) bad.push(`"${a.textContent}" runs into "${b.textContent}"`)
    })
  }
  return bad
}

/**
 * Runs inside a page and names everything that stands beside a line instead of on it. Two edges that are a few pixels
 * apart are never meant that way, so no list of lines has to be kept here.
 */
export function misses(): string[] {
  const bad: string[] = []
  const box = (e: Element) => e.getBoundingClientRect()
  const all = (rule: string, from: ParentNode = document) => [...from.querySelectorAll<HTMLElement>(rule)].filter((e) => { const r = box(e); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === 'visible' && !e.closest('.skip, .quick ul, .theatre, .shutter, dialog, .words:not([data-on])') })
  const name = (e: Element) => `<${e.tagName.toLowerCase()}${e.className ? '.' + e.className : ''}> ${(e.textContent || (e as HTMLImageElement).getAttribute('src') || '').slice(0, 32)}`
  const px = (e: Element, rule: string) => parseFloat(getComputedStyle(e).getPropertyValue(rule)) || 0
  const pen = document.createElement('canvas').getContext('2d')!
  const letter = (e: Element, text: string) => { const s = getComputedStyle(e); pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; return pen.measureText(text) }

  // the page has one left edge and one right edge, and the bar keeps to them
  const top = document.querySelector('.top')!
  const [left, right] = [px(top, 'padding-left'), document.documentElement.clientWidth - px(top, 'padding-right')]
  const off = (what: string, is: number, should: number, room = 0.75) => { if (Math.abs(is - should) > room) bad.push(`${what} is at ${is.toFixed(1)} instead of ${should.toFixed(1)}`) }
  off('the logo', box(document.querySelector('.brand img')!).left, left)
  off('the end of the bar', Math.max(...all('.top > .btn, .top summary').map((e) => box(e).right)), right)

  // what begins a line of its own: its left edge, without the nudge that brings a big letter back to the line
  const begins = all('main :is(h1, h2, h3, h4, h5, p, li, dt, dd, img, label, input, .btn, .tile, .tricky, .resume, .shots ul, .thumbs button), .foot :is(h2, p, .btn, address a), .words[data-on] > *')
    .filter((e) => !e.matches('.ways > :not(:first-child), .thumbs > :not(:first-child), address > :not(:first-child), .stack li, .plot .btn') && !e.closest('.shots li') && !(e.matches('.foot > img')))
  const near = (edges: [number, Element][], side: string) => {
    edges.sort((a, b) => a[0] - b[0])
    edges.slice(1).forEach(([x, e], i) => { const [w, o] = edges[i]; if (x - w > 0.75 && x - w < 10) bad.push(`${name(e)} misses the ${side} edge of ${name(o)} by ${(x - w).toFixed(1)}`) })
  }
  near(begins.map((e) => [box(e).left - (e.matches('h1, h2') ? px(e, 'margin-left') : 0), e]), 'left')
  near([...all('main :is(img, .tile, .tricky, .resume, .shots ul, input, .plot .btn)').filter((e) => !e.closest('.shots li, .thumbs, .tile, .rows') || e.matches('.tile')), ...all('.thumbs').map((e) => e.lastElementChild!)].map((e) => [box(e).right, e]), 'right')

  // titles: the first letter stands on the line of the text, and on every page the first words begin at the same height
  for (const e of all('main :is(h1, h2), .foot h2')) {
    const ink = box(e).left - letter(e, e.textContent![0]).actualBoundingBoxLeft - (box(e).left - px(e, 'margin-left'))
    if (Math.abs(ink) > 3) bad.push(`${name(e)} begins ${ink.toFixed(1)} beside its line`)
  }
  const h1 = document.querySelector<HTMLElement>('main h1')
  if (h1 && !h1.closest('.walk, .shut')) {
    const m = letter(h1, 'H'), size = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
    const caps = box(h1).top + scrollY + (px(h1, 'line-height') - size) / 2 + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent
    off('the top of the title', caps, px(h1.closest('.about, .list, .how, .shop > header')!, 'padding-top'), 3)
  }

  // in one row the names stand on one line, and so do the pictures
  for (const row of ['.tile', '.rows a']) for (const part of ['strong', 'img']) {
    const seen = all(row).map((e) => [box(e), box(e.querySelector(part)!)] as const)
    seen.slice(1).forEach(([r, p], i) => { const [q, o] = seen[i]; if (Math.abs(r.top - q.top) < 2 && Math.abs(p.top - o.top) > 0.75) bad.push(`${row} ${part}: ${(p.top - o.top).toFixed(1)} apart in one row`) })
  }

  // words in the middle of what is pressed
  for (const e of all('.btn, .top :is(.back, summary)')) {
    const mark = getComputedStyle(e, '::after') // the arrow of a link that opens a tab of its own stands beside them, and both together are in the middle
    const beside = mark.content === 'none' ? 0 : parseFloat(mark.width) + parseFloat(mark.borderRightWidth) + parseFloat(mark.marginLeft)
    const m = letter(e, 'H'), walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), range = document.createRange()
    for (let n; (n = walk.nextNode());) {
      range.selectNodeContents(n)
      const [t, b] = [range.getBoundingClientRect(), box(e)]
      if (!t.width) continue
      const low = t.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent / 2 - (b.top + b.height / 2)
      if (Math.abs(low) > 0.9) bad.push(`${name(e)}: the words are ${low.toFixed(1)} below the middle`)
      if (!e.matches('.back') && Math.abs(t.left - b.left - (b.right - t.right - beside)) > 1.5) bad.push(`${name(e)}: the words are not in the middle`)
    }
  }
  return [...new Set(bad)]
}
