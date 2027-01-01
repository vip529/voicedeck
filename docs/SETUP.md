# Setting up VoiceDeck

How to run it, change its settings, and find your way around its files. What it does is in the [README](../README.md).

## Run it

### On your own computer, with your Claude plan

You need Node 22.18 or later, and [Claude Code](https://code.claude.com/docs) signed in.

```sh
npm install
npm run local     # the whole app on http://localhost:8080
```

This runs all three agents on your computer, with a fresh copy of the sample each time. It needs no Sprites, Box or Deepgram. There is no sound, so you type instead of talking. `npm run stage` does the same with a scripted model, and `npm test` needs no model at all.

### On Fly.io, with prepaid credit

1. Create three Sprites: `voicedeck-conductor`, `voicedeck-analyst` and `voicedeck-editor`.
2. Give all three the Box connector, the Conductor also Deepgram, and the Conductor and the Analyst also Claude. "Claude (linked billing)" charges your Claude Console credit, with a monthly cap and no key to copy. The Anthropic connector with an API key works too.
3. Clone this repository and run `npm install` on each. On the Conductor, also run `npm run build`.
4. On the Conductor and the Analyst, write `LLM=anthropic` into a file named `.env`. On the Conductor, add `DESKS=everyone`.
5. On each, start its agent as the service `http` on port 8080: `node src/agents/<agent>/main.ts`.
6. Let the Conductor reach the services of the other two.
7. Run `npm run samples` once to put the sample family's papers in Box.
8. Open it to visitors: `fly sprites config update -o <org> voicedeck-conductor --url-auth public`.

Make only the Conductor public, and only with `DESKS=everyone`. Without it, whoever opens the address sits at the owner's desk.

### Switching between the two

`LLM` decides who pays, and nothing else changes: `claude-code` is your plan, `anthropic` is your prepaid credit. Change it in `.env` and run `sprite-env services restart http`. There is no fallback from one to the other.

### When the money runs out

VoiceDeck says so, and the forms stay open to look at. To get one mail each time it happens, give the Conductor the Resend connector and set `ALERT_EMAIL` in its `.env`. Once there is money again, VoiceDeck goes on by itself.

To repeat the tests above with the real model, on the Analyst:

```sh
npm run evaluate:reading                # the school sample
npm run evaluate:papers us-tax          # or flat-move, mountain-trek, new-job
```

## Settings

Every setting is an environment variable, or a line in `.env`, with a default in [`src/platform/config.ts`](../src/platform/config.ts). [`.env.example`](../.env.example) has the ones you are likely to change.

| Variable | Default | Meaning |
| --- | --- | --- |
| `STORE` | `box` | `disk` keeps the files in `DISK_ROOT` instead |
| `LLM` | `claude-code` | `anthropic` uses prepaid credit through a connector |
| `LLM_FAST_MODEL` | `claude-haiku-5-5` | Understands what you say |
| `LLM_SMART_MODEL` | `claude-sonnet-5-5` | Reads the papers |
| `DESKS` | `one` | `everyone` gives each visitor a private desk |
| `REQUESTS_PER_HOUR` | `400` | Sentences and papers from one visitor, to stop a machine |
| `ALERT_EMAIL` | none | Who hears that the credit is used up |
| `VOICE_EN`, `VOICE_HI` | `flux-priya-en`, `flux-shreya-hi` | Deepgram voices |
| `TIME_ZONE` | `Asia/Kolkata` | For saying when Claude is available again |
| `VITE_THEME` | `morning` | `night` for the dark theme, read by `npm run build` |

What belongs to each set of papers, such as its folder and who "my" refers to, is in `src/shared/constants/packages.ts`. Sentences live in `src/agents/conductor/copy/`, one file per language. Words on screen live in `src/web/copy/`, colours in `src/web/theme/`.

## What you can add

Up to 6 forms and 10 documents: PDFs with boxes you can type in, and PDFs with text, such as letters, bills and contracts. Each can be up to 10 MB, and a form can have 12 pages. The ready-made papers, and what to say with them, are in [`examples`](../examples).

## Files in Box

The agents never send each other data. They leave files in Box, and ring a doorbell that only says "look now". Each file has one writer, so there is nothing to lock. A Sprite can stop halfway, and it finishes the task when it wakes.

| Folder in Box | What is in it | Who writes |
| --- | --- | --- |
| `documents/`, `forms/` | Your papers and the blank forms | You, in Box or on the start screen |
| `tasks/`, `results/` | One file per request, one per answer | Conductor; Analyst and Editor |
| `state/graph.json` | Facts, where each was found, and which boxes use it | Analyst |
| `state/workspace.json` | What is in every box now | Editor |
| `history/` | Every change, so any of them can be undone | Editor |
| `outputs/`, `verification/` | Filled forms, redacted copies, and the checks those copies passed | Editor |

Every visitor gets a private desk, in a folder of its own under `visitors/`. Only the browser that first got it can open it. Each desk has its own papers and its own copy of the school sample, so two people can use VoiceDeck at the same time without seeing each other. Ready papers are read once and shared as `readings/`, and papers that someone adds never are.
