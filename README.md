# Nishit Jain, portfolio

A walk down a small 3D street in Mumbai. Each shop is a live client project. At the end of the street are two malls: one
where the real websites run on the screens of a ride and can be stepped into, and a market with a stall for each smaller project.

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
| `components/street/weather.ts`, `sound.ts` | The time of day and the real weather in Mumbai, and what the street sounds like |
| `public/work/` | The pictures, named `<project>-1.webp` and on |
| `public/websites/` | Films of the websites, seen until the real one has loaded |
| `public/doors/` | A sample of the wedding and festival invitations, without names or addresses |

Good to know:

- A link for one client: `/for/Chai-Point` paints that name on the empty shop, in the picture a chat shows too.
- The street has the light of Mumbai at that hour. To see another one: `/?sky=day`, `gold`, `dusk`, `night` or `rain`.
- `result` in `lib/projects.ts` is the one line to remember about a project. A client's own words go into `said`. Left out, nothing shows.
- The weather is the latest report from Mumbai airport (`lib/weather.ts`), asked for at most every half hour. Without one the sky is clear.
- A website joins the ride with `live: true` in `lib/projects.ts` and the short script at the end of its own `index.html`. Its server has to allow being shown in a frame.
- Steam, birds, night, rain, the train and the cat are recordings from [BigSoundBank](https://bigsoundbank.com) (CC0). Nothing plays until it is asked for.
- `/how` shows how the street is drawn, in four layers.

Devices that cannot draw 3D get a still picture of each set, with the same words and links.
