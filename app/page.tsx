import Image from 'next/image'
import Link from 'next/link'
import { Barcode } from '@/components/Barcode'
import { Bench } from '@/components/Bench'
import { Order } from '@/components/Order'
import { projects } from '@/lib/projects'

export default function Home() {
  return (
    <>
      <Bench />
      <section className="wrap work" id="work">
        <h2>Pull a tag</h2>
        <p className="lead">The barcodes are real. Go on, scan one.</p>
        <div className="tags">
          {projects.map((p, i) => (
            <Link key={p.slug} href={`/work/${p.slug}`} className={`tag t${i}${p.image ? '' : ' plain'}`}>
              {p.image && <Image src={p.image} alt={p.alt!} width={1440} height={900} sizes="(max-width: 640px) 94vw, 780px" />}
              <span className="tag-body">
                <span className="mono">{p.kind}</span>
                <span className="tag-name">{p.name}</span>
                <span className="tag-line">{p.line}</span>
              </span>
              <span className="tag-foot"><Barcode value={p.code} /><span className="mono">{p.code}</span></span>
            </Link>
          ))}
        </div>
      </section>
      <Order barcode={<Barcode value="THANK-YOU" />} />
    </>
  )
}
