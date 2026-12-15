# Nishit Jain, portfolio

A walk down a small 3D street in Mumbai. Each shop is a project.

Next.js, React and Three.js (react-three-fiber). No 3D models: everything on the street is drawn in code.

```bash
npm install
npm run dev
```

| Where | What |
|---|---|
| `lib/projects.ts` | Every project: text, colours and picture descriptions |
| `components/street/` | The 3D street, its shops and the walk |
| `components/Shots.tsx` | The picture carousel on each project page |
| `public/work/` | The pictures, named `<project>-1.jpg` and on |

Phones and computers that cannot draw 3D get a still picture of the street, with the same words.
