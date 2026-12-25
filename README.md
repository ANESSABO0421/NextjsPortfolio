# Anees Aboobacker, portfolio

Next.js 16, React 19, GSAP, Lenis and a little hand-written WebGL2. Every page is static.

```bash
npm install
npm run dev
```

## Where to change things

| What | File |
| --- | --- |
| Name, email, phone, links, menu | `src/lib/site.ts` |
| Projects: text, colour, order, links | `src/lib/projects.ts` |
| Jobs and education | `src/lib/experience.ts` |
| Tools in the dock | `src/lib/skills.ts` |
| The sentence and figures under the hero | `src/components/home/about.tsx` |
| The two cut-out photos | `public/people/`, measured in `src/lib/people.ts` |
| What people can choose to write about | `src/lib/letter.ts` |
| Colours, type and page transitions | `src/app/globals.css` |

## Changing the photos

Both are transparent PNGs, cropped close to the hair and the elbows.

- `cover.png` stands in the middle of the name on the home page. `src/lib/people.ts` says how far down the picture the forearms are, and the screens hang from that line. A new pose needs new numbers.
- `lean.png` is the "l" in "Let's talk". How tall he is and where the "k" goes is worked out at the top of `src/components/contact/lets-talk.module.css`.

## Adding a project

1. Add an entry to `src/lib/projects.ts`. The `id` is its address: `/work/<id>`.
2. Put a silent 16:9 loop in `public/film/<id>.mp4` (1280 × 720, 10 to 25 seconds, under 2 MB) and its first frame in `public/film/<id>.jpg`.
3. Run `npm run films` to rebuild the video that the ring on the home page plays. It holds up to nine projects.
4. Add a 1200 × 630 preview to `public/og/<id>.jpg` for links shared on social media.

To swap a film, give the new file a new name: browsers keep the old one for a year.
