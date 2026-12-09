# Mender: Self-Healing API Testing System

Mender watches API tests, finds out why one failed, and repairs the broken assertion by itself.
It only applies a fix when it is confident enough, and sends risky changes to a person.

## The problem

When a backend team renames a field or changes a type, many tests fail even though nothing is
really broken. QA engineers then spend hours rewriting assertions by hand. Mender removes most
of that work.

## How it works

1. Detect: a test fails after an API change.
2. Diagnose: the old and new responses are compared (removed, added and retyped fields).
3. Patch: the best replacement is chosen by value match and name similarity, with a confidence score.
4. Verify: the fix is applied only if the score is above the threshold you set. A removed field
   is never fixed automatically, because deleting a check could hide a real bug.

## Setup

```bash
git clone <your-repository-url>
cd mender
npm test
npm start
```

Open http://localhost:3000 in a browser. No packages need to be installed, because the project
uses only built-in Node.js modules (Node 20 or newer).

## Project structure

- `src/` server, healing engine, validation, history store
- `public/` dashboard (HTML, CSS, JavaScript)
- `tests/` automated tests run with `node --test`
- `.github/workflows/` continuous integration

## Run with Docker

```bash
docker build -t mender .
docker run -p 3000:3000 mender
```

## Links

- Demo video: (paste your link here)
- Live project: (paste your link here)
- LinkedIn post: (paste your link here, tag COPG Global and Zero Day Arena)
