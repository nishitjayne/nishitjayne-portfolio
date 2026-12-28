import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Facts } from '@/components/Facts'
import { Foot } from '@/components/Foot'
import { EMAIL } from '@/lib/me'
import { facts, page, share } from '@/lib/seo'

export const metadata: Metadata = page('/about', 'About me and resume', 'Nishit Jain, full stack developer in Mumbai: who I am, how I work, what I have built for clients, and my resume.', share.house)

const jobs = [
  {
    role: 'Full-Stack Developer', place: 'Freelance', when: 'Jun 2026 to Dec 2026',
    work: [
      { client: 'Dispatch Desk, for an enterprise client', slug: 'dispatch-desk', did: ['Main developer of a warehouse dispatch and approval portal, now used in production.', 'Connected it to SAP for material checks and stock posting.', 'Built approvals with several levels, by email link, with reminders when one is overdue.'] },
      { client: 'Mezvo Scan, for Mezvo', slug: 'mezvo', did: ['Stock and sales app for a bag brand that sells where there is often no signal.', 'Scans barcodes by camera and prints tags and slips over Bluetooth.'] },
      { client: 'Agency website, for SpaceGrow Media', slug: 'spacegrow', did: ['Live site built around a 3D solar system that visitors can fly through.'] },
    ],
  },
  {
    role: 'Mobile Application Developer', place: 'BVK Group, remote', when: 'Apr 2025 to May 2025',
    work: [{ client: '', slug: '', did: ['Reworked the app’s interface and integrated more than 200 optimised image assets.', 'Delivered responsive iOS and Android layouts, revised from user feedback.'] }],
  },
]
const tools = [
  ['Languages', 'TypeScript, JavaScript, Python, SQL'],
  ['What people see', 'React, Next.js, React Native, Three.js, Tailwind CSS'],
  ['What they don’t', 'Node.js, Express, Flask, PostgreSQL, Supabase, MongoDB'],
  ['AI and vision', 'Gemini API, Claude Code, OpenCV, scikit-learn'],
]

export default function About() {
  return (
    <>
      <div className="about">
        <Facts of={facts.about} />
        <h1>Hello, I&rsquo;m&nbsp;Nishit.</h1>
        <Image src="/about/study.webp" alt="My study in the house on the street: two screens full of code, a guitar, a Barcelona jersey with Messi and 10 on it and an India cricket jersey with Dhoni and 7" width={1920} height={1440} sizes="(max-width: 56.25em) 100vw, 56vw" loading="eager" fetchPriority="high" />
        <div className="hello">
          <p className="lead">I build software for places where the spreadsheet has stopped coping.</p>
          <div className="ways">
            <a className="btn" href={`mailto:${EMAIL}`}>Email me</a>
            <a className="btn quiet" href="#resume">Resume</a>
          </div>
        </div>
        <section className="intro">
          <p>One example: Mezvo sells bags at stalls where the internet drops in the middle of a sale. Their app had to work without it, so it does.</p>
          <p>I like the whole job, from the first conversation about what is going wrong to the day people start using the thing.</p>
          <p>I live in Mumbai and I am finishing a computer science degree. Away from the desk it is Barcelona on match nights, India whenever there is cricket, music, a good puzzle, and reading too much about space.</p>
        </section>

        <section className="habits">
          <h2>How I work</h2>
          <ul>
            <li><strong>The problem comes first.</strong> I ask what eats your time before I talk about features.</li>
            <li><strong>You see it early.</strong> A working link, then we make it better together.</li>
            <li><strong>I test the awkward cases.</strong> No signal, two people pressing the same button, very long names.</li>
          </ul>
        </section>

        <section className="after">
          <h2>After work</h2>
          <div>
            <Image src="/about/den.webp" alt="The gaming room upstairs, dark with pink and blue light: Counter-Strike and Valorant on two computers and a football match on the television" width={1600} height={920} sizes="(max-width: 56.25em) 100vw, 56vw" />
            <h3>Counter-Strike since I was five</h3>
            <p>That is where I learned to check every corner, and it has stuck. Valorant and FIFA run upstairs as well, and you can play all three.</p>
            <Link className="btn quiet" href="/#house">Come and play</Link>
          </div>
          <div>
            <Image src="/about/garage.webp" alt="In front of the house at night: a yellow and black Trident at the kerb, behind it a blue Skyline R34 and an orange Supra under a string of bulbs" width={1200} height={960} sizes="(max-width: 56.25em) 100vw, 40vw" />
            <h3>Things with engines</h3>
            <p>It is my own street, so I park what I like: a Trident in bumblebee yellow, a Skyline GT-R R34 and a Supra. Press them on the street and turn the sound up.</p>
          </div>
        </section>

        <section className="resume" id="resume">
          <div className="resume-top">
            <h2>Resume</h2>
            <a className="btn small" href="/Nishit-Jain-Resume.pdf" download>Download PDF</a>
          </div>
          <div className="jobs">
            <h3>Experience</h3>
            {jobs.map((j) => (
              <article key={j.role}>
                <h4>{j.role}</h4>
                <p className="when">{j.place}<span>{j.when}</span></p>
                {j.work.map((w) => (
                  <div className="client" key={w.client}>
                    {w.client && <h5><Link href={`/work/${w.slug}`}>{w.client}</Link></h5>}
                    <ul>{w.did.map((d) => <li key={d}>{d}</li>)}</ul>
                  </div>
                ))}
              </article>
            ))}
          </div>
          <aside>
            <h3>Education</h3>
            <p><strong>B.E. Computer Science Engineering</strong><br />Atharva College of Engineering, Mumbai<br />In progress</p>
            <h3>Tools</h3>
            <dl>{tools.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </aside>
        </section>
      </div>
      <Foot />
    </>
  )
}
