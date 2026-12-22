/**
 * The loading screen: a rolling shop shutter, padlocked, with the sign above it and a note taped on.
 * It comes with the page, so it is the first thing anyone sees, and rolls up once the 3D scene is ready.
 */
export function Shutter({ up, slow, sign, what }: { up: boolean; slow: boolean; sign: string; what: string }) {
  return (
    <div className={`shutter${up ? ' up' : ''}`} role="status" aria-hidden={up}>
      <div className="board">{sign}</div>
      <span className="bulbs" aria-hidden>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} />)}</span>
      <p className="note">Gone for chai.<br />Back in a second.</p>
      <p className="opening">{slow ? 'Slow connection, nearly open' : `Opening ${what}`}</p>
      {/* a padlock through the hasp at the foot of the shutter, the way every shop is shut for the night */}
      <span className="hasp" aria-hidden><span className="lock"><i /></span></span>
    </div>
  )
}
