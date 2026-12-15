export type Project = {
  slug: string
  wall: string // its shop on the street: wall and sign colours
  trim: string
  name: string
  kind: string
  line: string
  shop: string // what the caption says outside the shop
  problem: string
  built: string[]
  tricky: string
  stack: string
  shots: string[] // what each picture shows; the files are /work/<slug>-1.jpg and on
  link?: { href: string; label: string }
}

export const EMAIL = 'nishitjain2002b@gmail.com'
export const GITHUB = 'https://github.com/nishitjayne'
export const LINKEDIN = 'https://www.linkedin.com/in/nishit-jain-807a473b1'

export const projects: Project[] = [
  {
    slug: 'mezvo', wall: '#f0a08a', trim: '#c9264f', name: 'Mezvo Scan', kind: 'Client app',
    line: 'Stock and sales for a bag brand that sells where there is no signal.',
    shop: 'They sell bags where there is no signal. The phone on the counter remembers every sale and catches up later.',
    problem: 'Mezvo sells vegan bags at auctions and stalls. The internet drops, the queue does not, and somebody still has to know which bag went to whom.',
    built: [
      'Every scan and sale is saved on the phone first and syncs when the connection returns.',
      'The camera reads barcodes, and a Bluetooth printer makes the tags and delivery slips.',
      'Staff and admins see different things. Returns, unpaid sales and Excel reports are covered.',
    ],
    tricky: 'Two phones with no signal cannot ask a server for the next product code. So each phone gets its own letter, and that letter goes into the codes it makes.',
    stack: 'React, TypeScript, Supabase, IndexedDB, Web Bluetooth',
    shots: [
      'Mezvo Scan sales report on a laptop, with sample data',
      'Selling three bags on a laptop: tags scanned, prices, customer and payment',
      'Stock search on a laptop, with where each bag is',
      'Mezvo Scan on phones: home, a sale, and stock',
    ],
  },
  {
    slug: 'spacegrow', wall: '#8d88dd', trim: '#4a469c', name: 'SpaceGrow Media', kind: 'Client website',
    line: 'A marketing site with a solar system behind it.',
    shop: 'They asked for a website. They got one with a solar system behind it.',
    problem: 'A social media agency in Mumbai needed a site people would remember after closing the tab.',
    built: [
      'The planets sit where they really are today, worked out from orbital data.',
      'Visitors can leave the page and fly around, then come back and get in touch.',
      'The 3D library loads in its own bundle, apart from the rest of the page.',
    ],
    tricky: 'Space is mostly empty, which makes for a dull website. The planets keep their true sizes relative to each other, and Explore mode lets people travel between them.',
    stack: 'Three.js, WebGL, JavaScript, Vite',
    shots: [
      'SpaceGrow Media home page with Earth filling the right side',
      'Explore mode parked next to Saturn, with its facts',
      'Services section with Jupiter behind it',
      'SpaceGrow Media on phones',
    ],
    link: { href: 'https://spacegrowmedia.com', label: 'Visit SpaceGrow' },
  },
  {
    slug: 'maplenest', wall: '#8fc7a2', trim: '#2d6b52', name: 'MapleNest', kind: 'Concept site',
    line: 'House hunting that starts with the street.',
    shop: 'Most property sites start with the kitchen. This one starts with the street, and has 56 sample homes to wander past.',
    problem: 'Property sites show you kitchens. This one shows you the neighbourhood first. It is a concept set in Canada, with sample listings.',
    built: [
      '56 sample listings across 7 provinces, with search and filters.',
      'A mortgage calculator that follows Canadian lending rules.',
      'Scrolling walks you through a house, room by room, without an animation library.',
    ],
    tricky: 'A picture link that works can still show the wrong thing. One early batch had a tropical beach labelled Halifax, so every house photo is now checked by eye.',
    stack: 'React, Tailwind CSS, Vite',
    shots: [
      'MapleNest home page with a painted Victorian house and a search bar',
      'Listings with photos, prices and details',
      'The kitchen stop of the scroll-driven house walk',
      'Canadian mortgage calculator',
      'MapleNest on phones: home, listings and calculator',
    ],
    link: { href: 'https://canadian-realty.vercel.app', label: 'Visit MapleNest' },
  },
  {
    slug: 'dispatch-desk', wall: '#7fc9c6', trim: '#236b73', name: 'Dispatch Desk', kind: 'Client portal',
    line: 'Nothing leaves the warehouse without the right yes.',
    shop: 'Every box here needs the right person to say yes. It checks with SAP, asks them by email, and reminds them if they forget.',
    problem: 'A large company sends material between sites every day. Each dispatch needs approval, and the stock in SAP has to match what actually left. The client stays unnamed, and every record in these screens is made up.',
    built: [
      'I was the main developer of the portal, which is now used in production.',
      'It connects to SAP to check materials and post stock.',
      'Approvals run through several levels, with different approvers for each site and reminders when one is overdue.',
      'I moved the backend from MongoDB to PostgreSQL, with automated tests on the API and the screens.',
    ],
    tricky: 'An approval is no use if the approver never opens the portal. So they can approve or reject straight from the email.',
    stack: 'React, TypeScript, Node.js, Express, PostgreSQL, SAP',
    shots: [
      'Dispatch Desk dashboard with sample data: counts on top and a list of dispatches with their approval progress',
      'Approval screen with sample data: the request, its items, and Approve, Rectify and Reject buttons',
      'Dispatch Desk on phones: dashboard, list and approval',
    ],
  },
  {
    slug: 'invitations', wall: '#f3c667', trim: '#a86412', name: 'Golden Doors', kind: 'Invitations',
    line: 'Festival invitations that open like temple doors.',
    shop: 'Two families wanted festival invitations to remember. Tap the seal and the doors open.',
    problem: 'A festival invitation usually arrives as a blurry image in a family chat. Two families got doors for Ganesh Utsav instead.',
    built: [
      'Tap the seal and a pair of gold doors opens onto the invitation.',
      'Plain HTML, CSS and JavaScript, with no framework and no build step.',
    ],
    tricky: 'It had to open from a link in a family chat, with no app and no instructions. So it starts with one thing to press: a big gold seal.',
    stack: 'HTML, CSS, JavaScript',
    shots: [
      'Closed gold doors with a round seal in the middle',
      'The opened invitation: a small temple under a string of marigolds',
      'Both invitations on phones, closed and open',
    ],
  },
  {
    slug: 'lead-qualifier', wall: '#e3a6c4', trim: '#8a2f63', name: 'AI Lead Qualifier', kind: 'Python tool',
    line: 'Small robots that look for customers and ask before writing to them.',
    shop: 'Small robots find businesses and draft the emails. A person reads every one before it goes.',
    problem: 'Finding businesses with weak websites is slow work, and cold email goes wrong when nobody reads it first.',
    built: [
      'Separate agents find businesses, audit their websites and draft an email.',
      'A person approves each email before it is sent.',
    ],
    tricky: 'Letting software email strangers on its own is a bad idea. The last step always belongs to a person.',
    stack: 'Python, Gemini API, Google Places API',
    shots: [
      'A drafted email waiting for approval in the terminal, with a made-up business',
      'The list of found businesses with status and website score, all made up',
    ],
    link: { href: 'https://github.com/nishitjayne/ai-lead-qualifier', label: 'Read the code' },
  },
]

/** Smaller work: no shop on the street, but a page of its own. */
export const stalls: Project[] = [
  {
    slug: 'knowledge-bounty', wall: '#ffe08a', trim: '#7a5200', name: 'Knowledge Bounty', kind: 'Web app',
    line: 'Stuck at work? Put a bounty on it.',
    shop: '',
    problem: 'Someone on your team already knows the answer. The hard part is finding out who.',
    built: [
      'Post a problem with a reward, and a teammate claims it, chats and earns points.',
      'A leaderboard shows who helps the most.',
      'Six themes to pick from, one of them called Punk.',
    ],
    tricky: 'Two people press Claim in the same second. The database checks and claims in a single step, so the second person is told it is taken.',
    stack: 'React, Node.js, Express, MongoDB, Three.js',
    shots: [
      'Knowledge Bounty board with two sample bounties on a radar background',
      'The same board in the Professional theme',
      'The same board in the Haze theme',
      'Knowledge Bounty on phones',
    ],
    link: { href: 'https://knowledge-bounty.vercel.app', label: 'Open the demo' },
  },
  {
    slug: 'identity-service', wall: '#a8d8b9', trim: '#1f6b4c', name: 'Identity Service', kind: 'Backend project',
    line: 'An ID card that keeps its secrets until you ask.',
    shop: '',
    problem: 'Names, phone numbers and ID numbers usually sit in a database where anyone with access can read them.',
    built: [
      'Each private detail is encrypted on its own, and only the one you ask for is opened.',
      'Every look, sign-in and role change is written to a log.',
      'Eleven automated tests, including forged and expired logins.',
    ],
    tricky: 'A stolen login can be used quietly for weeks. Here each renewal code works once. If a used one comes back, that session is closed.',
    stack: 'Node.js, Express, SQLite, AES-256-GCM, JWT',
    shots: [
      'A green identity card with one detail revealed and two still hidden, using sample data',
      'The sign-in screen',
      'Identity card on phones: sign in, hidden, and one detail revealed',
    ],
    link: { href: 'https://github.com/nishitjayne/lendenclub-identitymicro-service', label: 'Read the code' },
  },
  {
    slug: 'face-attendance', wall: '#c8bdf0', trim: '#4b2fc4', name: 'Face Attendance', kind: 'Computer vision',
    line: 'A webcam that takes the register.',
    shop: '',
    problem: 'Roll call eats the start of every lecture. A webcam does not need to shout names.',
    built: [
      'Recognises enrolled people from a webcam and marks them present.',
      'Keeps numbers made from a face, not the photos, and deletes them when asked.',
      'Gives you the day as a spreadsheet, absentees included.',
    ],
    tricky: 'An early version gave 82 of 100 stranger photos somebody’s name. With a stricter match, tested on people it was not tuned on, it named 0 of 200 strangers. Those were tidy portraits, so a real classroom would be harder.',
    stack: 'Python, Flask, OpenCV, SQLite',
    shots: [
      'The register with seven sample people, while the webcam watches a cartoon cat and finds no face',
      'Adding a person, with the box that confirms they agreed',
      'Face Attendance on phones',
    ],
    link: { href: 'https://github.com/nishitjayne/attendance-system', label: 'Read the code' },
  },
  {
    slug: 'event-portal', wall: '#f6b89a', trim: '#b23c17', name: 'Event Portal', kind: 'Design prototypes',
    line: 'Five ways to sell a party ticket.',
    shop: '',
    problem: 'Before building a ticket portal, it helps to see it. So the same one is drawn five different ways.',
    built: [
      'Five directions, each with a screen for the buyer and one for the organiser.',
      'Covers ticket types, sales, orders, event creation and door check-in.',
    ],
    tricky: 'Five versions of one thing easily end up as one version in five colours. Each of these has its own layout, not only its own palette.',
    stack: 'HTML, CSS, JavaScript',
    shots: [
      'Dark ticket-buying screen with four sample events and three ticket types',
      'The organiser screen: sales, orders and event creation',
      'Block Party direction in loud yellow and pink',
      'Programme direction, laid out like an event listing',
      'Saffron direction with a sidebar',
      'Glass direction with frosted tiles',
      'Three of the directions on phones',
    ],
    link: { href: 'https://github.com/nishitjayne/event-organizer-portal', label: 'See the prototypes' },
  },
  {
    slug: 'velmesa', wall: '#b9c6f5', trim: '#303188', name: 'Velmesa', kind: 'Landing page',
    line: 'Nine blobs with a lot of feelings.',
    shop: '',
    problem: 'The starting point was a set of mockups. The job was making them feel alive without making anyone seasick.',
    built: [
      'Nine background shapes morph and travel as you scroll.',
      'When you stop, they drift on their own.',
    ],
    tricky: 'Shapes that react to every pixel of scrolling look nervous. These follow the scroll with some weight, then settle.',
    stack: 'React, Framer Motion, Tailwind CSS',
    shots: [
      'Velmesa landing page with soft coloured shapes behind the headline',
      'Further down the page, with the shapes in new places',
      'Velmesa on phones',
    ],
    link: { href: 'https://velmessa.vercel.app', label: 'Visit Velmesa' },
  },
  {
    slug: 'ready', wall: '#ffc48f', trim: '#a84a00', name: 'Ready!', kind: 'App prototype',
    line: 'Interview practice that looks like a game.',
    shop: '',
    problem: 'Practising for interviews is dull, so people skip it. This borrows the path-and-level idea from language apps.',
    built: [
      'A learning path with animated steps and results that open in place.',
      'The screens and movement are built. The AI part is not connected yet.',
    ],
    tricky: 'Long lists and moving parts are hard on cheaper phones, so the list only draws what is on screen.',
    stack: 'React Native, Expo, TypeScript',
    shots: [
      'Ready! on phones: welcome, sign in and the learning path',
      'A practice result: summary and key moments',
    ],
    link: { href: 'https://github.com/nishitjayne/readyai', label: 'Read the code' },
  },
]

export const everything = [...projects, ...stalls]
