export type Project = {
  slug: string
  code: string // what the printed barcode says when scanned
  name: string
  kind: string
  line: string
  problem: string
  built: string[]
  tricky: string
  stack: string
  image?: string
  alt?: string
  link?: { href: string; label: string }
}

export const EMAIL = 'nishitjain2002b@gmail.com'
export const GITHUB = 'https://github.com/nishitjayne'
export const LINKEDIN = 'https://www.linkedin.com/in/nishit-jain-807a473b1'

export const projects: Project[] = [
  {
    slug: 'mezvo', code: 'NJ-MEZVO', name: 'Mezvo Scan', kind: 'Client app',
    line: 'Stock and sales for a bag brand that sells where there is no signal.',
    problem: 'Mezvo sells vegan bags at auctions and stalls. The internet drops, the queue does not, and somebody still has to know which bag went to whom.',
    built: [
      'Every scan and sale is saved on the phone first and syncs when the connection returns.',
      'The camera reads barcodes, and a Bluetooth printer makes the tags and delivery slips.',
      'Staff and admins see different things. Returns, unpaid sales and Excel reports are covered.',
    ],
    tricky: 'Two phones with no signal cannot ask a server for the next product code. So each phone gets its own letter, and that letter goes into the codes it makes.',
    stack: 'React, TypeScript, Supabase, IndexedDB, Web Bluetooth',
    image: '/work/mezvo.jpg', alt: 'Two Mezvo Scan screens with sample data: a printed barcode and a sale being entered',
  },
  {
    slug: 'spacegrow', code: 'NJ-SPACE', name: 'SpaceGrow Media', kind: 'Agency website',
    line: 'A marketing site with a solar system behind it.',
    problem: 'A social media agency in Mumbai needed a site people would remember after closing the tab.',
    built: [
      'The planets sit where they really are today, worked out from orbital data.',
      'Visitors can leave the page and fly around, then come back and get in touch.',
      'The 3D library loads in its own bundle, apart from the rest of the page.',
    ],
    tricky: 'Space is mostly empty, which makes for a dull website. The planets keep their true sizes relative to each other, and Explore mode lets people travel between them.',
    stack: 'Three.js, WebGL, JavaScript, Vite',
    image: '/work/spacegrow.jpg', alt: 'SpaceGrow Media home page with Earth filling the right side',
    link: { href: 'https://spacegrowmedia.com', label: 'Visit SpaceGrow' },
  },
  {
    slug: 'maplenest', code: 'NJ-MAPLE', name: 'MapleNest', kind: 'Concept site',
    line: 'House hunting that starts with the street.',
    problem: 'Property sites show you kitchens. This one shows you the neighbourhood first. It is a concept set in Canada, with sample listings.',
    built: [
      '56 sample listings across 7 provinces, with search and filters.',
      'A mortgage calculator that follows Canadian lending rules.',
      'Scrolling walks you through a house, room by room, without an animation library.',
    ],
    tricky: 'A picture link that works can still show the wrong thing. One early batch had a tropical beach labelled Halifax, so every house photo is now checked by eye.',
    stack: 'React, Tailwind CSS, Vite',
    image: '/work/maplenest.jpg', alt: 'MapleNest home page with a painted Victorian house and a search bar',
    link: { href: 'https://canadian-realty.vercel.app', label: 'Visit MapleNest' },
  },
  {
    slug: 'knowledge-bounty', code: 'NJ-BOUNTY', name: 'Knowledge Bounty', kind: 'Web app',
    line: 'Stuck at work? Put a bounty on it.',
    problem: 'Someone on your team already knows the answer. The hard part is finding out who.',
    built: [
      'Post a problem with a reward, and a teammate claims it, chats and earns points.',
      'Two people can press Claim at the same moment and only one of them gets it.',
      'Six themes to pick from, one of them called Punk.',
    ],
    tricky: 'Two people press Claim in the same second. The database checks and claims in a single step, so the second person is told it is taken.',
    stack: 'React, Node.js, Express, MongoDB, Three.js',
    image: '/work/bounty.jpg', alt: 'Knowledge Bounty board with two open bounties on a radar background',
    link: { href: 'https://knowledge-bounty.vercel.app', label: 'Open the demo' },
  },
  {
    slug: 'invitations', code: 'NJ-DOORS', name: 'Golden Doors', kind: 'Invitations',
    line: 'Festival invitations that open like temple doors.',
    problem: 'A festival invitation usually arrives as a blurry image in a family chat. Two families got doors for Ganesh Utsav instead.',
    built: [
      'Tap the seal and a pair of gold doors opens onto the invitation.',
      'Plain HTML, CSS and JavaScript, with no framework and no build step.',
    ],
    tricky: 'It had to open from a link in a family chat, with no app and no instructions. So it starts with one thing to press: a big gold seal.',
    stack: 'HTML, CSS, JavaScript',
    image: '/work/invitations.jpg', alt: 'Closed gold doors with a round seal in the middle',
  },
  {
    slug: 'lead-qualifier', code: 'NJ-LEADS', name: 'AI Lead Qualifier', kind: 'Python tool',
    line: 'Small robots that look for customers and ask before writing to them.',
    problem: 'Finding businesses with weak websites is slow work, and cold email goes wrong when nobody reads it first.',
    built: [
      'Separate agents find businesses, audit their websites and draft an email.',
      'A person approves each email before it is sent.',
    ],
    tricky: 'Letting software email strangers on its own is a bad idea. The last step always belongs to a person.',
    stack: 'Python, Gemini API, Google Places API',
    link: { href: 'https://github.com/nishitjayne/ai-lead-qualifier', label: 'Read the code' },
  },
]
