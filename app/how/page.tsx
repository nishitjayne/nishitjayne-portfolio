import { readFileSync } from 'node:fs'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Facts } from '@/components/Facts'
import { Foot } from '@/components/Foot'
import { Layers } from '@/components/Layers'
import { corners } from '@/components/scene/light'
import street from '@/components/street/set'
import { GITHUB, HOME } from '@/lib/me'
import { page } from '@/lib/seo'

export const metadata: Metadata = page('/how', 'How I drew this street', 'The 3D street of Nishit Jain in four layers: lines, paint, light and the finished picture. No 3D model files, all of it written in code.')

// counted while the site is built, so the page cannot claim a number that is no longer true
const kits = Object.values(street())
const round = (n: number) => (Math.round(n / 1000) * 1000).toLocaleString('en-US')
const count = { corners: round(corners(street())), triangles: round(kits.reduce((sum, k) => sum + k.index.length / 3, 0)), lamps: kits.reduce((sum, k) => sum + k.lamps.length, 0), kb: Math.round(readFileSync('public/light/street.gz').length / 1024) }

export default function How() {
  return (
    <>
      <div className="how">
        <Facts of={[{ '@type': 'TechArticle', headline: 'How I drew this street', url: `${HOME}/how`, author: { '@id': `${HOME}/#me`, '@type': 'Person', name: 'Nishit Jain' } }]} />
        <h1>How I drew this street.</h1>
        <Layers />
        <section>
          <h2>The light is worked out once</h2>
          <p>The street has {count.corners} corners and {count.lamps} lamps. From every corner my laptop follows 1,024 rays of light until they reach a lamp or the sky. That takes minutes, so it happens before you arrive. Your phone only reads the answer, a file of {count.kb} KB.</p>
        </section>
        <section>
          <h2>The sky is real</h2>
          <p>It follows the height of the sun over Mumbai at this minute. The clock on the market winds it on by half a day. Rain comes when you open the water tank on the first roof.</p>
        </section>
        <section>
          <h2>Nothing was downloaded from a model shop</h2>
          <p>All {count.triangles} triangles come out of plain code: a shutter is a loop, a palm is a curve with leaves. Even the cat is one skin over a set of bones, and its walk is worked out step by step.</p>
        </section>
        <section>
          <h2>It has to run on a normal phone</h2>
          <p>Every surface shares one small drawing program. A slow device gets a softer picture before it gets a jerky one, and a device without 3D gets a still picture with the same words.</p>
        </section>
        <div className="ways"><Link className="btn" href="/">Take the walk</Link><a className="btn quiet" href={`${GITHUB}/nishitjayne-portfolio`} target="_blank" rel="noopener">Read the code</a></div>
      </div>
      <Foot />
    </>
  )
}
