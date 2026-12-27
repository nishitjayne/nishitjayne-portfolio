export type Project = {
  slug: string
  wall: string // the colour one walks through on the way in
  name: string
  kind: string
  line: string
  problem: string
  built: string[]
  tricky: string
  stack: string
  shots: string[] // what each picture shows; the files are /work/<slug>-1.webp and on
  mid?: true // the first picture is composed round its middle, so a narrow tile shows the middle and not the left side
  link?: { href: string; label: string }
  result: string // the one line to remember, in my own words
  /** What the client says, in their own words. Only the real thing, or nothing. */
  said?: { words: string; who: string; role: string }
  live?: true // it may be shown in a frame, so the ride can open the real site
}

/** Live work for clients: the shops on the street. */
export const clients: Project[] = [
  {
    slug: 'mezvo', wall: '#f0a08a', name: 'Mezvo Scan', kind: 'Client app',
    line: 'Stock and sales for a bag brand that sells where there is no signal.',
    problem: 'Mezvo sells vegan bags at auctions and stalls. The internet drops, the queue does not, and somebody still has to know which bag went to whom.',
    built: [
      'Every scan and sale is saved on the phone first and syncs when the connection returns.',
      'The camera reads barcodes, and a Bluetooth printer makes the tags and delivery slips.',
      'Staff and admins see different things. Returns, unpaid sales and Excel reports are covered.',
    ],
    tricky: 'Two phones with no signal cannot ask a server for the next product code. So each phone gets its own letter, and that letter goes into the codes it makes.',
    stack: 'React, TypeScript, Supabase, IndexedDB, Web Bluetooth',
    result: 'The signal drops. The sale does not.',
    shots: [
      'Mezvo Scan sales report on a laptop, with sample data',
      'Selling three bags on a laptop: tags scanned, prices, customer and payment',
      'Stock search on a laptop, with where each bag is',
      'Mezvo Scan on phones: home, a sale, and stock',
    ],
  },
  {
    slug: 'spacegrow', wall: '#8d88dd', name: 'SpaceGrow Media', kind: 'Client website',
    line: 'A marketing site with a solar system behind it. The planets sit where they really are today.',
    problem: 'A social media agency in Mumbai needed a site people would remember after closing the tab.',
    built: [
      'The planets sit where they really are today, worked out from orbital data.',
      'Visitors can leave the page and fly around, then come back and get in touch.',
      'The 3D library loads in its own bundle, apart from the rest of the page.',
    ],
    tricky: 'Space is mostly empty, which makes for a dull website. The planets keep their true sizes relative to each other, and Explore mode lets people travel between them.',
    stack: 'Three.js, WebGL, JavaScript, Vite',
    result: 'Every agency promises the moon. This one shows you where Saturn is tonight.',
    shots: [
      'SpaceGrow Media home page with Earth filling the right side',
      'Explore mode parked next to Saturn, with its facts',
      'Services section with Jupiter behind it',
      'SpaceGrow Media on phones',
    ],
    link: { href: 'https://spacegrowmedia.com', label: 'Visit the site' }, live: true,
  },
  {
    slug: 'dispatch-desk', wall: '#7fc9c6', name: 'Dispatch Desk', kind: 'Client portal',
    line: 'Nothing leaves the warehouse without the right yes.',
    problem: 'A large company sends material between sites every day. Each dispatch needs approval, and the stock in SAP has to match what actually left. The client stays unnamed, and every record in these screens is made up.',
    built: [
      'I was the main developer of the portal, which is now used in production.',
      'It connects to SAP to check materials and post stock.',
      'Approvals run through several levels, with different approvers for each site and reminders when one is overdue.',
      'I moved the backend from MongoDB to PostgreSQL, with automated tests on the API and the screens.',
    ],
    tricky: 'An approval is no use if the approver never opens the portal. So they can approve or reject straight from the email.',
    stack: 'React, TypeScript, Node.js, Express, PostgreSQL, SAP',
    result: 'They never have to open the portal. The approval still arrives.',
    shots: [
      'Dispatch Desk dashboard with sample data: counts on top and a list of dispatches with their approval progress',
      'Approval screen with sample data: the request, its items, and Approve, Rectify and Reject buttons',
      'Dispatch Desk on phones: dashboard, list and approval',
    ],
  },
]

/** Every website, in the order they come round in the website mall. */
export const sites: Project[] = [
  clients[1],
  {
    slug: 'kali-house', wall: '#a9c3cf', name: 'Kali House', kind: 'Concept site',
    line: 'A concept for a café with rooms in Kasol. It turns from winter to summer at a tap.',
    problem: 'A house in the mountains is two houses: one under snow, one beside a loud green river. Most booking pages show a single sunny photo all year. This is a concept with sample rooms and prices.',
    built: [
      'Winter with falling snow, or summer. The photos and words change, and prices follow the dates you pick.',
      'The valley behind the page is a photo or a 3D scene, whichever you like better.',
      'Scrolling folds the opening picture into an album of the house.',
    ],
    tricky: 'Change the season halfway down the page and the picture that changes is out of sight. So it opens out of its button and stays there until you are done.',
    stack: 'React, Three.js, CSS, Vite',
    result: 'Snow at the door, or a river in the sun. One tap decides.',
    shots: [
      'Kali House in winter: snow falling in front of the valley, and a booking bar',
      'The rooms, with photos and winter prices',
      'The café menu, one course at a time',
      'Kali House on phones: the opening, the rooms and the menu',
    ],
    link: { href: 'https://kali-house.vercel.app', label: 'Visit the site' }, live: true,
  },
  {
    slug: 'dhuan', wall: '#e58a7b', name: 'Dhuan', kind: 'Concept site',
    line: 'A concept for a café in Kasol, drawn as a gig poster that moves. Tap the sky and ink falls in.',
    problem: 'Hostels in the mountains all sell the same sunset. This one is a psychedelic poster instead: real mountains, cut out of a photo and set in front of a sky of flowing ink. Rooms and prices are samples.',
    built: [
      'A tap on the scenery lets a drop fall in, and it spreads the way marbled paper is made.',
      'The menu stands on a tray that turns to the plate you choose.',
      'The beds are four doors in two inks. Choose one and it shows the real room.',
    ],
    tricky: 'The first version flickered on phones. Now a check films the page, counts how often any spot goes from light to dark, and stops me from publishing if that is too often.',
    stack: 'React, Three.js, CSS, Vite',
    result: 'Everyone in the hills sells the sunset. Here you stir the sky.',
    mid: true,
    shots: [
      'Dhuan in winter: snowy mountains in front of a sky of orange and pink ink',
      'Four beds behind four printed doors',
      'The menu on its turning tray',
      'Dhuan on phones: the opening, the beds and the menu',
    ],
    link: { href: 'https://dhuan.vercel.app', label: 'Visit the site' }, live: true,
  },
  {
    slug: 'maplenest', wall: '#8fc7a2', name: 'MapleNest', kind: 'Concept site',
    line: 'A concept for house hunting in Canada. It starts with the street, not the kitchen.',
    problem: 'Property sites show you kitchens. This one shows you the neighbourhood first. It is a concept set in Canada, with sample listings.',
    built: [
      '56 sample homes across 7 provinces. Change the search and they glide to their new places.',
      'A mortgage calculator that follows Canadian lending rules.',
      'Scrolling walks you through a house: each door opens a crack, then you step into the next room. No animation library.',
    ],
    tricky: 'A picture link that works can still show the wrong thing. One early batch had a tropical beach labelled Halifax, so every house photo is now checked by eye.',
    stack: 'React, Tailwind CSS, Vite',
    result: 'You do not buy a kitchen. You buy the walk home.',
    mid: true,
    shots: [
      'MapleNest home page with a painted Victorian house and a search bar',
      'Listings with photos, prices and details',
      'The kitchen stop of the scroll-driven house walk',
      'Canadian mortgage calculator',
      'MapleNest on phones: home, listings and calculator',
    ],
    link: { href: 'https://canadian-realty.vercel.app', label: 'Visit the site' }, live: true,
  },
  {
    slug: 'velmesa', wall: '#b9c6f5', name: 'Velmesa', kind: 'Design concept',
    line: 'Five questions show the shape of your team, and where the two of you see it differently.',
    problem: 'It began as a set of mockups for a leadership company that does not exist. A pretty page with nothing to do on it is forgotten, so it got something to do.',
    built: [
      'Five questions draw a soft shape, and it changes with every answer.',
      'Send the link, a colleague answers too, and both shapes lie on top of each other.',
      'The widest gap becomes the plan for a meeting of fifteen minutes.',
    ],
    tricky: 'Two people have to compare answers without an account or a server. The answers travel inside the link itself, five digits long.',
    stack: 'React, Vite, CSS',
    result: 'Every team has a gap. Five questions draw it.',
    shots: [
      'Velmesa: a headline, a team seen through the V of the logo, and soft coloured shapes',
      'Five answers and the shape they make, over the shape of a colleague',
      'Velmesa on phones',
    ],
    link: { href: 'https://velmessa.vercel.app', label: 'Visit the site' }, live: true,
  },
  {
    slug: 'invitations', wall: '#f3c667', name: 'Golden Doors', kind: 'Invitations',
    line: 'Festival invitations for two families. Tap the seal and the doors open.',
    problem: 'A festival invitation usually arrives as a blurry image in a family chat. Two families got doors for Ganesh Utsav instead.',
    built: [
      'Tap the seal and a pair of gold doors opens onto the invitation.',
      'Plain HTML, CSS and JavaScript, with no framework and no build step.',
    ],
    tricky: 'It had to open from a link in a family chat, with no app and no instructions. So it starts with one thing to press: a big gold seal.',
    stack: 'HTML, CSS, JavaScript',
    result: 'A picture gets a thumbs up. A pair of gold doors gets opened.',
    mid: true,
    shots: [
      'Closed gold doors with a round seal in the middle',
      'The opened invitation: a small temple under a string of marigolds',
      'Both invitations on phones, closed and open',
    ],
    link: { href: '/doors/index.html', label: 'Open the doors' }, live: true,
  },
]

/** Smaller work: the stalls of the market. */
export const stalls: Project[] = [
  {
    slug: 'knowledge-bounty', wall: '#e2b878', name: 'Knowledge Bounty', kind: 'Web app',
    line: 'Stuck at work? Put a bounty on it.',
    problem: 'Someone on your team already knows the answer. The hard part is finding out who.',
    built: [
      'Post what you are stuck on and what the helper gets for it, from a filter coffee to a movie ticket.',
      'It goes up as a wanted poster. A teammate offers to help, you two talk, and only the one who asked can call it solved.',
      'The list of who helps the most is counted from bounties that were really solved.',
      'Every name gets its own face, from old Japanese woodblock portraits.',
    ],
    tricky: 'Two people press the button in the same second. The database checks and claims in a single step, so exactly one gets it and the other is told so. A test sends twenty people at once.',
    stack: 'React, Node.js, Express, MongoDB',
    result: 'The answer sits two desks away. Now there is a price on its head.',
    shots: [
      'Knowledge Bounty: wanted posters nailed to a ship deck, and who helps the most',
      'Posting a bounty at the harbour: the poster fills in as you type',
      'The same board at night',
      'Knowledge Bounty on phones: the board, a chat, and what is solved',
    ],
    link: { href: 'https://knowledge-bounty.vercel.app', label: 'Open the demo' },
  },
  {
    slug: 'identity-service', wall: '#a8d8b9', name: 'Identity Service', kind: 'Backend project',
    line: 'An ID card that keeps its secrets until you ask.',
    problem: 'Names, phone numbers and ID numbers usually sit in a database where anyone with access can read them.',
    built: [
      'Each private detail is encrypted on its own, and only the one you ask for is opened.',
      'Every look, sign-in and role change is written to a log.',
      'Eleven automated tests, including forged and expired logins.',
    ],
    tricky: 'A stolen login can be used quietly for weeks. Here each renewal code works once. If a used one comes back, that session is closed.',
    stack: 'Node.js, Express, SQLite, AES-256-GCM, JWT',
    result: 'Read the whole database. The secrets still look like noise.',
    shots: [
      'A green identity card with one detail revealed and two still hidden, using sample data',
      'The sign-in screen',
      'Identity card on phones: sign in, hidden, and one detail revealed',
    ],
    link: { href: 'https://github.com/nishitjayne/lendenclub-identitymicro-service', label: 'Read the code' },
  },
  {
    slug: 'face-attendance', wall: '#c8bdf0', name: 'Face Attendance', kind: 'Computer vision',
    line: 'A webcam that takes the register.',
    problem: 'Roll call eats the start of every lecture. A webcam does not need to shout names.',
    built: [
      'Recognises enrolled people from a webcam and marks them present.',
      'Keeps numbers made from a face, not the photos, and deletes them when asked.',
      'Gives you the day as a spreadsheet, absentees included.',
    ],
    tricky: 'An early version gave 82 of 100 stranger photos somebody’s name. With a stricter match, tested on people it was not tuned on, it named 0 of 200 strangers. Those were tidy portraits, so a real classroom would be harder.',
    stack: 'Python, Flask, OpenCV, SQLite',
    result: 'It would rather miss you than mistake you for somebody else.',
    shots: [
      'The register with seven sample people, while the webcam watches a cartoon cat and finds no face',
      'Adding a person, with the box that confirms they agreed',
      'Face Attendance on phones',
    ],
    link: { href: 'https://github.com/nishitjayne/attendance-system', label: 'Read the code' },
  },
  {
    slug: 'event-portal', wall: '#f6b89a', name: 'Event Portal', kind: 'Design prototypes',
    line: 'Five ways to sell a party ticket.',
    problem: 'Before building a ticket portal, it helps to see it. So the same one is drawn five different ways.',
    built: [
      'Five directions, each with a screen for the buyer and one for the organiser.',
      'Covers ticket types, sales, orders, event creation and door check-in.',
    ],
    tricky: 'Five versions of one thing easily end up as one version in five colours. Each of these has its own layout, not only its own palette.',
    stack: 'HTML, CSS, JavaScript',
    result: 'Better to argue over five drawings than over one finished portal.',
    shots: [
      'Dark ticket-buying screen with four sample events and three ticket types',
      'The organiser screen: sales, orders and event creation',
      'Block Party direction in loud yellow and pink',
      'Programme direction, laid out like an event listing',
      'Saffron direction with a sidebar',
      'Glass direction with frosted tiles',
      'Three of the directions on phones',
    ],
    link: { href: 'https://github.com/nishitjayne/event-organizer-portal', label: 'See all five' },
  },
  {
    slug: 'lead-qualifier', wall: '#e3a6c4', name: 'AI Lead Qualifier', kind: 'Python tool',
    line: 'Small robots that look for customers and ask before writing to them.',
    problem: 'Finding businesses with weak websites is slow work, and cold email goes wrong when nobody reads it first.',
    built: [
      'Separate agents find businesses, audit their websites and draft an email.',
      'A person approves each email before it is sent.',
    ],
    tricky: 'Letting software email strangers on its own is a bad idea. The last step always belongs to a person.',
    stack: 'Python, Gemini API, Google Places API',
    result: 'The robots do the legwork. A person presses send.',
    shots: [
      'A drafted email waiting for approval in the terminal, with a made-up business',
      'The list of found businesses with status and website score, all made up',
    ],
    link: { href: 'https://github.com/nishitjayne/ai-lead-qualifier', label: 'Read the code' },
  },
  {
    slug: 'ready', wall: '#e8a0a6', name: 'Ready!', kind: 'App for phones and the web',
    line: 'Say it to a microphone called Mike before you say it to an interviewer.',
    problem: 'Practising for interviews is dull, so people skip it. Then the first time they answer out loud is in the room.',
    built: [
      'Mike asks a real question. You speak or type, and see which points of a good answer you covered.',
      'Every point says why it matters, and one good answer can be read or listened to.',
      'Every star you earn lights a bulb in the sign over the stage, and one star opens the next question.',
      'Pace, length and filler words, when you speak.',
    ],
    tricky: 'Judging an answer usually means sending it to a paid service. Here it stays on the phone: every point knows the words people use for it, and you can tick what it missed.',
    stack: 'React Native, Expo, TypeScript',
    result: 'Be nervous in front of Mike. Be ready in front of them.',
    shots: [
      'Ready! on a laptop: Mike the microphone on his stage, and the questions as tickets',
      'After an answer: the stars, and each point with the reason it matters',
      'Ready! on phones: the stage, an answer, and the result',
    ],
    link: { href: 'https://github.com/nishitjayne/readyai', label: 'Read the code' },
  },
]

export const everything = [...new Set([...clients, ...sites, ...stalls])]
