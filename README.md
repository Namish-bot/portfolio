# Namish C, portfolio

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

Needs Node 20.9 or newer.

## Where things are

| Path | What it does |
| --- | --- |
| `lib/content.ts` | All facts and text: projects, languages, tools, competitions |
| `lib/themes.ts` | The three rooms: white, olive, gold |
| `components/sections/` | Hero, About, Projects, Skills, Competitions, Contact |
| `components/sections/ProjectControls.tsx` | The buttons that run each project model |
| `components/models/` | One file per 3D model. `kit.tsx` has shared materials, parts and placement |
| `components/ui/ModelSlot.tsx` | The box on the page a model stands in; handles drag to turn |
| `components/providers/Room.tsx` | Sets the page colours for a block |
| `components/canvas/` | Canvas, tile sculpture, lights, camera, GLSL |
| `lib/play.ts`, `lib/slots.ts`, `lib/stage.ts` | Live state shared by page and 3D |
| `lib/logos.ts` | Logos from Simple Icons (CC0) |

## Adding a screenshot

Put the file in `public/projects/`, then add one line to that project in `lib/content.ts`:

```ts
image: { src: "/projects/liad.png", alt: "LIAD app showing a flagged part" },
```

It appears under that project's text.

## Notes

- The 3D models illustrate each idea; they do not run the real networks. The figures beside them come from the résumé.

- `three` is held at 0.187 because `postprocessing` 6.39 does not accept 0.188 yet.
- The morph exists twice, in `shaders/tiles.ts` (drawing) and `tilePosition()` in
  `formations.ts` (raycasting). Change both together.
- The console shows one `THREE.Clock` deprecation notice. It comes from React Three Fiber.
