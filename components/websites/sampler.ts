/**
 * A browser on Windows builds a small program for every kind of drawing the first time it meets one: up to half a second
 * each, and the whole screen stands still meanwhile. The six websites bring some thirty kinds along, so a first visitor
 * felt every arrival. Here one of each is drawn, too faint to see, while the shutter is still down: side by side they take
 * little longer than the slowest, and the browser keeps them for good.
 * The kinds come from recordings of whole rides (tracing category skia.shaders): everything that took over 90 ms.
 */
export function sampler() {
  const windows = (navigator as { userAgentData?: { platform: string } }).userAgentData?.platform === 'Windows'
  if (!windows || navigator.hardwareConcurrency < 8) return // elsewhere they are quick, and a small computer would need seconds for all of them
  const box = document.createElement('div')
  box.className = 'sampler'
  box.innerHTML = [6, 2].map((n) => `<p>${'<img src="/light/sampler.svg" alt="">'.repeat(n)}</p>`).join('')
  document.body.append(box)
  return box
}
