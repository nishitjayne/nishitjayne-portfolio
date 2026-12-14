import JsBarcode from 'jsbarcode'

/** A real Code 128 barcode, drawn on the server so it costs the visitor no script. */
export function Barcode({ value }: { value: string }) {
  const out: { encodings?: { data: string }[] } = {}
  JsBarcode(out, value, { format: 'CODE128' })
  const bits = (out.encodings ?? []).map((e) => e.data).join('')
  const bars = [...bits.matchAll(/1+/g)].map((m) => `M${m.index + 10} 0h${m[0].length}v30h-${m[0].length}z`).join('')
  return (
    <svg className="barcode" viewBox={`0 0 ${bits.length + 20} 30`} preserveAspectRatio="none" role="img" aria-label={`Barcode ${value}`}>
      <path d={bars} fill="#14181b" shapeRendering="crispEdges" />
    </svg>
  )
}
