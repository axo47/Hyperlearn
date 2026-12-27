# EasyLearn web app, with a chat layout

Our own web app for EasyLearn, in React and TypeScript. It exists next to `apps/web` so that the team can compare the two. They share nothing, and both can run at the same time: `apps/web` on port `5173`, this one on `5174`.

## Start

It needs [Node.js](https://nodejs.org/) 24 and the API. The first time, set up the API as explained in [its README](../api/README.md).

In a first terminal, from `apps/api`:

```bash
docker compose up -d mongo
uv run fastapi dev
```

In a second one, from this folder:

```bash
npm ci
npm run dev
```

Then open <http://localhost:5174>, not `127.0.0.1`: Google and the session cookie need one name. Use Chrome, Edge or Firefox, because Safari refuses the cookie without HTTPS.

## Dictation

The microphone button uses the speech recognition of the browser: Chrome, Edge, Safari, and Firefox from version 160 on a computer, which first downloads a large model. Elsewhere the button is not shown, but some browsers show it and then refuse. The browser may send the voice to a company, such as Google for Chrome; our server never receives it. Browsers only give the microphone to `localhost` or to a site in HTTPS.

## What is not real yet

- The tutor's answers are simulated, in `src/api/tutor.ts`.
- Conversations stay in the browser, separately for each account. They do not follow the student to another device.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app, which reloads when the code changes |
| `npm run check` | Checks the types |
| `npm run build` | Checks the types, then builds the app into `dist/` |
| `npm test` | Runs the tests |
| `npm run types` | Writes `src/api/generated.ts` from the API |

**After a change in the API's routes, run `npm run types`** and commit the result. It needs `uv`, but neither MongoDB nor a `.env`.

The check on GitHub fails when `generated.ts` no longer matches the API: its routes, what they receive and answer, and the length limits shown to students. It does not notice a new or renamed error code, such as `wrong_password`, because the API's description does not list them. Add it by hand to `errors` in `src/text/`, or students see "Something went wrong".

## Where things are

- Every sentence that students see is in `src/text/`, one file per language, in English by default. To add a language, copy `fr.ts`, translate it, and add it to `texts` in `useText.ts`. `npm run check` then asks for its variant for dictation, in `useDictation.ts`.
- Only `src/api/client.ts` sends requests.
- Colours and base styles are in `src/app/styles.css`. A large component has its own CSS file next to it.
