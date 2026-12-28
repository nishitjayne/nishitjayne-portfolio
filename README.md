# Nishit Jain, portfolio

A walk down a small 3D street in Mumbai. Each shop is a live client project. At the end of the street are two malls: one
where the real websites run on the screens of a ride and can be stepped into, and a market with a stall for each smaller project.
Behind them stands a house: code downstairs, and upstairs three games that can be played.

**Live:** https://nishitjayne-portfolio.vercel.app

![The street at dusk](public/share/street.jpg)

Next.js, React and Three.js. No 3D models: everything is drawn in code, and the light is worked out once and saved.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run bake` | Works out the light and the cat again. Needed after something in a 3D set moves; `npm test` says when |
| `npm run stalls` | Makes the small pictures on the market stalls again |
| `npm run pictures` | Takes every still picture of the sets again, or some: `npm run pictures share`. After `npm run build` |
| `npm test` | Quick checks of words, pictures, light and layout |
| `npm run check` | The above, then opens the built site in an Edge or Chrome that nobody sees and presses everything. About five minutes, after `npm run build` |

A push builds the site and runs `npm run check` first.

| Where | What |
|---|---|
| `lib/projects.ts` | Every project: text, colours, links and picture descriptions |
| `lib/seo.ts` | Titles, descriptions and share pictures |
| `components/scene/` | What all three sets share: the stage, the light, the cat, the speech bubble |
| `components/street/`, `websites/`, `market/` | One 3D set each |
| `components/street/home.ts`, `den.ts`, `garage.ts` | The house: the study, the gaming room, and the cars and the motorbike in front |
| `components/games/` | The three games upstairs: two shooters against bugs and a football match |
| `components/Live.tsx` | The real websites on the ride |
| `components/street/weather.ts`, `sound.ts` | The time of day and the real weather in Mumbai, and what the street sounds like |
| `public/work/` | The pictures, named `<project>-1.webp` and on |
| `public/light/` | The light of each set, the cat, and a sheet of samples (see below) |
| `public/websites/` | Films of the websites, seen until the real one has loaded |
| `public/doors/` | A sample of the wedding and festival invitations, without names or addresses |

Good to know:

- A link for one client: `/for/Chai-Point` paints that name on the empty shop, in the picture a chat shows too.
- The street has the light and the weather of Mumbai at that hour. To see another one: `/?sky=day`, `gold`, `dusk` or `night`, also with weather: `/?sky=day+rain`, `day+haze`, `day+cloud`. `/?sky=feast` has the fireworks of Diwali and New Year's Eve.
- By day the sun throws real shadows (`shadows` in `components/scene/outside.ts`), and the words over the sky are dark instead of cream (`data-day` in `app/globals.css`). Evening falls on the way down the street, whenever the walk began.
- Everything that answers a press counts towards a small hunt (`components/street/hunt.ts`). The last find sets off the fireworks.
- The vehicles and the games are drawn from scratch after photos and published measurements. There are no logos and no pictures from the games in here, and none should be added.
- `result` in `lib/projects.ts` is the one line to remember about a project. A client's own words go into `said`. Left out, nothing shows.
- The weather is the latest report from Mumbai airport (`lib/weather.ts`), asked for at most every half hour. Without one the sky is clear.
- Every sound is a recording of the real thing, and nothing plays until it is asked for. They are from [BigSoundBank](https://bigsoundbank.com) (CC0), apart from the engines:
  - Triumph, three cylinders: [rsn267 on Freesound](https://freesound.org/people/rsn267/sounds/584586/) (CC0)
  - Toyota Supra A80: [Fabio Rojas Pichardo](https://commons.wikimedia.org/wiki/File:Toyota_Supra_(A80)_-_engine_and_exhaust_sound_(YouTube_YlRjnMnHRO4).opus), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), cut and equalised
  - Nissan Skyline GT-R R34: [Matteo Torrisi, Officina Del Pilota](https://commons.wikimedia.org/wiki/File:Nissan_Skyline_GT-R_R34_-_engine_and_exhaust_sound_(YouTube_GWgYGT9IM4E).opus), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), cut and equalised. The last two ask to be named wherever the sound is used, so the names on `/how` stay
- `/how` shows how the street is drawn, in four layers.

Devices that cannot draw 3D get a still picture of each set, with the same words and links.

## The ride

![The merry-go-round with a website on every screen](public/share/websites.jpg)

Six real websites, each running inside the screen that faces the visitor. The one in front scrolls along with the page.
Whoever steps inside has it to themselves. Once it has been read it goes back to its top, behind the visitor's back.

The ride tells a website how far down it should be, from 0 to 1, and the website says when it has loaded. This stands in its own `index.html`:

```html
<script>
  if (parent !== window) {
    document.documentElement.style.scrollbarWidth = 'none'
    addEventListener('message', ({ source, data }) => {
      if (source !== parent || typeof data?.ride !== 'number') return
      const page = document.documentElement
      page.scrollTo({ top: data.ride * (page.scrollHeight - innerHeight), behavior: 'instant' })
    })
    addEventListener('load', () => parent.postMessage('ride', '*'))
  }
</script>
```

Another website also needs a server that allows being shown in a frame, `live: true` in `lib/projects.ts`, its colour in
`components/websites/moods.ts`, a seat in `components/websites/plan.ts` and its films in `public/websites/`. The checks fail until all of it is there.

## What keeps it fast

- Nothing heavy happens while something moves. The next website loads when the visitor rests or is halfway down this one, and three are open at a time, two on a phone. The first one wakes up behind the title.
- A website is painted with exactly the dots that are seen by whoever steps inside. With more it would be slower. With fewer its letters would be soft, and its lists would open in the wrong place.
- A helper on another processor core puts the sets together (`components/scene/builder.ts`). It has to stay a file of its own: a helper that imports its own starter never finishes building.
- A browser on Windows builds a small program for each new kind of drawing, up to half a second each, and stands still meanwhile. `public/light/sampler.svg` shows it the slow ones while the shutter is still down. For the same reason no gradient has more than four colours or runs round a point.
- The stage draws a little softer when the graphics card is slow, and not at all when nobody looks.

**Measuring it:** use a normal window. A tab that a browser extension controls stops for up to a second where no visitor does. Give every website a name of its own, such as `kali.localhost`, or they share one process and hold each other up.
