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
const light = readFileSync('public/light/street.gz')
const count = { corners: round(corners(street())), triangles: round(kits.reduce((sum, k) => sum + k.index.length / 3, 0)), lamps: kits.reduce((sum, k) => sum + k.lamps.length, 0), rays: light.readUInt32LE(4).toLocaleString('en-US'), kb: Math.round(light.length / 1024) }

export default function How() {
  return (
    <>
      <div className="how">
        <Facts of={[{ '@type': 'TechArticle', headline: 'How I drew this street', url: `${HOME}/how`, author: { '@id': `${HOME}/#me`, '@type': 'Person', name: 'Nishit Jain' } }]} />
        <h1>How I drew this street.</h1>
        <Layers />
        <section>
          <h2>The light is worked out once</h2>
          <p>The street has {count.corners} corners and {count.lamps} lamps. From every corner my laptop follows {count.rays} rays of light until they reach a lamp or the sky. That takes minutes, so it happens before you arrive. Your phone only reads the answer, a file of {count.kb} KB.</p>
        </section>
        <section>
          <h2>The sky is real</h2>
          <p>It follows the height of the sun over Mumbai at this minute. Wind the clock on the market and night turns into day, or day into night. Rain comes when you open the water tank on the first roof.</p>
        </section>
        <section>
          <h2>Nothing was downloaded from a model shop</h2>
          <p>All {count.triangles} triangles come out of plain code: a shutter is a loop, a palm is a curve with leaves. Even the cat is one skin over a set of bones, and its walk is worked out step by step.</p>
        </section>
        <section>
          <h2>The engines are real</h2>
          <p>The bike you hear is a <a href="https://freesound.org/people/rsn267/sounds/584586/" target="_blank" rel="noopener">Triumph with three cylinders</a>, recorded by rsn267. The <a href="https://commons.wikimedia.org/wiki/File:Toyota_Supra_(A80)_-_engine_and_exhaust_sound_(YouTube_YlRjnMnHRO4).opus" target="_blank" rel="noopener">Supra</a> is one filmed by Fabio Rojas Pichardo, the <a href="https://commons.wikimedia.org/wiki/File:Nissan_Skyline_GT-R_R34_-_engine_and_exhaust_sound_(YouTube_GWgYGT9IM4E).opus" target="_blank" rel="noopener">GT-R</a> one by Matteo Torrisi, Officina Del Pilota. I cut both shorter. They share them under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>
        </section>
        <section>
          <h2>It has to run on a normal phone</h2>
          <p>Every surface shares one small drawing program. A slow device gets a softer picture before it gets a jerky one, and a device without 3D gets a still picture with the same words.</p>
        </section>
        <section>
          <h2>The screens upstairs can be played</h2>
          <p>The three screens in the gaming room do not show videos. Each is a small 3D world with its own light, drawn while you walk past. Press one and it is your turn.</p>
        </section>
        <section>
          <h2>A browser tests it before you do</h2>
          <p>Before a new version goes live, a browser walks down the street by itself, as a laptop and as a phone. It presses everything that answers, measures whether any line is cut off and times the pictures. If one thing is off, nothing goes live.</p>
        </section>
        <div className="ways"><Link className="btn" href="/#mezvo">Take the walk</Link><a className="btn quiet" href={`${GITHUB}/nishitjayne-portfolio`} target="_blank" rel="noopener">Read the code</a></div>
      </div>
      <Foot />
    </>
  )
}
