# VoiceDeck

**Fill once. Speak changes. Update everywhere.**

Forms ask for the same things in different ways. Add the ones you have to fill and the documents that already hold your details. VoiceDeck fills them all, and then you change them by talking. Your hands can stay in the dough.

It works with any fillable PDF. To try it without your own papers, open the sample: five school forms and seven documents from an invented family.

Built for [Fly.io Hack-mas](https://fly.io/hackmas/) on three Sprites, with Box and Deepgram as connectors.

## What you can say

| You say | What happens |
| --- | --- |
| "Complete my forms using my existing documents. Ask me only what you don't know." | Reads the documents, fills every box it is sure of, and asks about the rest |
| "Show me both." | Puts the two documents that disagree side by side |
| "Change my phone number everywhere, but leave the emergency contact unchanged." | Shows every box that will change, and why the others stay. Writes only after "go ahead" |
| "Undo that." | Every box goes back, on every form |
| "Make a copy for the transport office, without medical or financial details." | Blacks out the rest, then opens the copy again to prove the text is gone |
| "Explain to my mother in Hindi what is left." | A spoken walkthrough that moves to each box as it is mentioned |
| "पहला सिग्नेचर कहाँ करना है?" | Goes to the first signature box |

Replace a document in Box and VoiceDeck notices, then offers the change as a preview.

## What it can work with

| | Works | Does not work |
| --- | --- | --- |
| Forms | PDFs with boxes you can type in, up to 12 pages | Flat PDFs and scans without such boxes. It says so when you add one |
| Documents | PDFs with real text: letters, bills, contracts, notes | Photos and scans, because it does not read pictures |
| Both | Up to 10 MB each, 6 forms and 10 documents | PDFs with a password |

Tick boxes, lists, signatures and signing dates are always left to you. It can talk in Hindi, but it fills boxes in the Latin alphabet, because most PDF forms have no other letters.

A paper you take off the start screen is no longer used, but the file stays in Box, because the connector cannot delete.

## Three agents, one Box folder

The agents never send each other data. They leave files in a shared Box folder, and ring a doorbell that only says "look now".

```mermaid
flowchart LR
  You((You)) <-->|voice| C[Conductor<br/>listens, decides, speaks]
  C <-->|tasks and results| B[(Box folder)]
  A[Analyst<br/>reads documents and forms] <--> B
  E[Editor<br/>writes and redacts PDFs] <--> B
```

Your own papers are in `my-papers/` and the sample is in `school-sample/`. Each has the same folders inside, except that the tasks of both wait in one place.

| Folder in Box | What is in it | Who writes |
| --- | --- | --- |
| `documents/`, `forms/` | Your papers and the blank forms | You, in Box or on the start screen |
| `tasks/`, `results/` | One file per request, one per answer | Conductor; Analyst and Editor |
| `state/graph.json` | Facts, where each was found, and which boxes use it | Analyst |
| `state/workspace.json` | What is in every box now | Editor |
| `history/` | Every change, so any of them can be undone | Editor |
| `outputs/`, `verification/` | Filled forms, redacted copies, and the checks those copies passed | Editor |

Each file has one writer, so there is nothing to lock. A Sprite can stop halfway, and it finishes the task when it wakes.

## Rules it keeps

- The model works out what you mean. Plain code decides which boxes change, so a preview is exactly what gets written.
- Unsure boxes stay empty until you answer.
- Signatures and dates of signing are always left to a person.
- A redacted copy is saved only if its text, form fields and metadata all pass the check.
- Credentials stay with Sprites connectors. The code only sees a URL.

## Run it

You need Node 22.18 or later. The tests need no accounts:

```sh
npm install
npm test
node tests/support/stage.ts   # the whole app on localhost:8080, with a scripted model and no sound
```

On Fly.io:

1. Create three Sprites: `voicedeck-conductor`, `voicedeck-analyst` and `voicedeck-editor`.
2. Give all three the Box connector, and the Conductor the Deepgram connector.
3. Clone this repository and run `npm install` on each. On the Conductor, also run `npm run build`.
4. On each, start its agent as the service `http` on port 8080: `node src/agents/<agent>/main.ts`.
5. Let the Conductor reach the services of the other two.
6. Sign in to Claude Code on the Conductor and the Analyst, or set `LLM=anthropic` and add an Anthropic connector.
7. Run `npm run samples` once to put the sample family's papers in Box.

Keep the Conductor private. Whoever opens it can read the documents.

## Settings

Every setting is an environment variable with a default in [`src/platform/config.ts`](src/platform/config.ts).

| Variable | Default | Meaning |
| --- | --- | --- |
| `STORE` | `box` | `disk` keeps the files in `DISK_ROOT` instead |
| `LLM` | `claude-code` | `anthropic` uses an API key through a connector |
| `LLM_FAST_MODEL`, `LLM_SMART_MODEL` | `sonnet` | Models for commands, and for reading documents |
| `VOICE_EN`, `VOICE_HI` | `flux-priya-en`, `flux-shreya-hi` | Deepgram voices |
| `TIME_ZONE` | `Asia/Kolkata` | For saying when Claude is available again |
| `VITE_THEME` | `morning` | `night` for the dark theme, read by `npm run build` |

What belongs to each set of papers, such as its folder and who "my" refers to, is in `src/shared/constants/packages.ts`. Sentences live in `src/agents/conductor/copy/`, one file per language. Words on screen live in `src/web/copy/`, colours in `src/web/theme/`.

## Sample data

The Sharma family is invented, and so are all their papers.

## Licence

AGPL-3.0-or-later, because VoiceDeck uses MuPDF.
