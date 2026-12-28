# Nurture web app

The parent-facing app: React + TypeScript + Vite + Tailwind CSS v4, built from the [design prototype](https://claude.ai/artifact/JFD61zUVTA2rpKPdwAqXz6).

## Run it

The app needs the API running (from the project root):

```bash
uvicorn app.api.main:api --reload
```

Then, in `web/`:

```bash
npm install
npm run dev       # http://localhost:5173
```

Vite forwards `/api/*` to `http://localhost:8000`, so the browser only ever talks to its own origin (see `vite.config.ts`).

Other scripts: `npm run build` (type-check and production build), `npm run lint` (oxlint).

## How it's organised

| Path | What it does |
|---|---|
| `src/api/client.ts` | The only code that calls the backend. Types mirror the Pydantic models in `app/api/main.py` |
| `src/lib/store.tsx` | App state (children, conversations, settings) with a reducer, saved to `localStorage` |
| `src/lib/useStore.ts` | The `useStore()` hook and store types |
| `src/lib/parseAnswer.ts` | Turns the coach's markdown answer into an intro, cited steps, uncited ideas and limits |
| `src/lib/content.ts` | Curated activities, guides, books and milestones, each quoting its CDC or AAP source. Never AI-generated |
| `src/lib/illustrations.ts` | The prototype's hand-drawn SVG illustrations |
| `src/components/` | Shared UI: answer card, concern card, emergency screen, sheets, ask box, voice input |
| `src/screens/` | One file per route |

## Routes

| Route | Screen |
|---|---|
| `/welcome`, `/child/new` | Onboarding |
| `/` | Home: ask box, topics, guide progress, activity of the day |
| `/ask/:id` | A conversation |
| `/explore/:tab` | Activities, guides, books, milestones |
| `/activity/:id`, `/guide/:id` | Detail screens |
| `/history`, `/profile`, `/child/:id` | History, settings, child profiles |

## Design decisions

- **Category drives the screen.** `emergency` takes over the whole screen with call buttons (always red, even in night mode). `professional_concern` shows the doctor-preparation card. `general` shows the parsed answer.
- **Every cited step has a source chip.** It opens the exact passage that was retrieved, with a link to the page.
- **Uncited suggestions are labelled** "General suggestions, not from a source".
- **Honest waiting state.** The API doesn't stream progress yet, so the app doesn't fake step-by-step progress.
- **Voice input** uses the browser's Web Speech API (Chrome, Safari). The parent sees and can edit the words before sending.

## Not built yet (needs the backend)

- Sign-in and server-side storage. Everything is saved in this browser only.
- Conversation memory: each follow-up is answered on its own, because the API has no `thread_id` yet.
- Streaming answers and live progress steps.
- Saving feedback (thumbs up/down are stored locally only).
