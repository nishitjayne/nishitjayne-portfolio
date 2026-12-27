# Nishit Jain, portfolio

A walk down a small 3D street in Mumbai. Each shop is a live client project. At the end of the street are two malls: one
where every website turns on a ride and can be scrolled live, and a market with a stall for each smaller project.

**Live:** https://nishitjayne-portfolio.vercel.app

Next.js, React and Three.js. No 3D models: everything is drawn in code, and the light is worked out once and saved.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run bake` | Works out the light again. Needed after something in a 3D set moves; `npm test` says when |
| `npm run stalls` | Makes the small pictures on the market stalls again |
| `npm test` | Quick checks of words, pictures and layout |
| `npm run check` | The above, then opens the built site in Edge or Chrome and presses everything |

A push builds the site and runs `npm run check` first.

| Where | What |
|---|---|
| `lib/projects.ts` | Every project: text, colours, links and picture descriptions |
| `lib/seo.ts` | Titles, descriptions and share pictures |
| `components/scene/` | What all three sets share: the stage, the light, the speech bubble |
| `components/street/`, `websites/`, `market/` | One 3D set each |
| `components/street/weather.ts`, `sound.ts` | The time of day in Mumbai, the rain, and what the street sounds like |
| `public/work/` | The pictures, named `<project>-1.webp` and on |
| `public/websites/` | Films of the websites for the ride |

Good to know:

- A link for one client: `/for/Chai-Point` paints that name on the empty shop, in the picture a chat shows too.
- The street has the light of Mumbai at that hour. To see another one: `/?sky=day`, `gold`, `dusk`, `night` or `rain`.
- A client's words or a result go into `said` and `result` in `lib/projects.ts`. Left out, nothing shows.
- `/how` shows how the street is drawn, in four layers.

Devices that cannot draw 3D get a still picture of each set, with the same words and links.
