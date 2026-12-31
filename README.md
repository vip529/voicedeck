# VoiceDeck

**Fill once. Speak changes. Update everywhere.**

Five school forms ask for the same things in five different ways. VoiceDeck fills all of them from the documents you already have, and then you change them by talking. Your hands can stay in the dough.

Built for [Fly.io Hack-mas](https://fly.io/hackmas/) on three Sprites, with Box and Deepgram as connectors.

## What you can say

| You say | What happens |
| --- | --- |
| "Complete all five applications using my existing documents. Ask me only what you don't know." | Reads the documents, fills every box it is sure of, and asks about the rest |
| "Show me both." | Puts the two documents that disagree side by side |
| "Change my phone number everywhere, but leave the emergency contact unchanged." | Shows every box that will change, and why the others stay. Writes only after "go ahead" |
| "Undo that." | Every box goes back, on every form |
| "Make a copy for the transport office, without medical or financial details." | Blacks out the rest, then opens the copy again to prove the text is gone |
| "Explain to my mother in Hindi what is left." | A spoken walkthrough that moves to each box as it is mentioned |
| "पहला सिग्नेचर कहाँ करना है?" | Goes to the first signature box |

Replace a document in Box and VoiceDeck notices, then offers the change as a preview.

## Three agents, one Box folder

The agents never send each other data. They leave files in a shared Box folder, and ring a doorbell that only says "look now".

```mermaid
flowchart LR
  You((You)) <-->|voice| C[Conductor<br/>listens, decides, speaks]
  C <-->|tasks and results| B[(Box folder)]
  A[Analyst<br/>reads documents and forms] <--> B
  E[Editor<br/>writes and redacts PDFs] <--> B
```

| Folder in Box | What is in it | Who writes |
| --- | --- | --- |
| `documents/`, `forms/` | Your papers and the blank forms | You |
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
| `SPEAKER` | `father` | Who "my" refers to |
| `VITE_THEME` | `morning` | `night` for the dark theme, read by `npm run build` |

Sentences live in `src/agents/conductor/copy/`, one file per language. Words on screen live in `src/web/copy/`, colours in `src/web/theme/`.

## Sample data

The Sharma family is invented, and so are all their papers.

## Licence

AGPL-3.0-or-later, because VoiceDeck uses MuPDF.
