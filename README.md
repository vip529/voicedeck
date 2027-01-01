# VoiceDeck

**Fill once. Speak changes. Update everywhere.**

VoiceDeck fills a stack of PDF forms from the documents you already have. When something changes, you say it once, and every form is updated.

> "Change my phone number everywhere, but leave the emergency contact unchanged."

**[Try it live](https://http--voicedeck-conductor--default--vipin-yadav-969.sprites.app)**, no sign-in needed. You get a private desk. Open the school sample, put a ready set on it, or add your own PDFs. Chrome works best for talking, and you can type too.

![Five school forms. Seven phone number boxes are lit up and joined to the new number, and three emergency contact boxes are locked.](docs/one-sentence.png)

*One sentence, five forms. Seven boxes will change, and three stay, because there the number belongs to an emergency contact.*

Built for [Fly.io Hack-mas](https://fly.io/hackmas/) on three Sprites, with Box, Deepgram and Claude as connectors.

## One sentence updates every form

- **It knows what a box means.** "Father's mobile", "Payer mobile" and "Guardian contact" are the same number. An emergency contact is there for another reason.
- **You see it first.** Every box that will change lights up, every box that stays says why, and nothing is written until you say "go ahead".
- **Same form, same file.** Only the boxes you asked for change. The layout stays, and your blank original is never touched.
- **Take it back.** "Undo that" restores every box on every form.

It is paperwork for people who can't or don't want to type: hands in dough, sore wrists, or a parent who would rather talk, in English or Hindi.

## What you can say

| You say | What happens |
| --- | --- |
| "Fill my forms." | Reads your documents, fills what it is sure of, and asks only about the rest |
| "Show me both." | Puts the two documents that disagree side by side |
| "We moved. Our new address is 90 River Lane, Apt 12, Dayton, OH 45403. Change it everywhere." | Splits the address into street, apartment, city, state and ZIP code where a form wants it in pieces |
| "Go ahead." "Undo that." "Redo." | Writes the change on every form, takes it back, and writes it again |
| "Make a copy for the transport office, without medical or financial details." | Blacks out the rest, then opens the copy again to prove the text is gone |
| "Explain to my mother in Hindi what is left." | A spoken walkthrough that moves to each box as it is mentioned |
| "पहला सिग्नेचर कहाँ करना है?" | Goes to the first signature box |

Replace a document in Box, and VoiceDeck notices and offers the change as a preview.

## Tested on real tax forms

We gave it the IRS's own blank Form 1040 and Form 2441 for 2024, and four invented papers of an invented family.

![The top of Form 1040, with names, social security numbers, address and children filled in](docs/form-1040.png)

It found its way around tables, split names and addresses, and one cell per digit. It left the tax sums to the person, and asked about the rest.

| Papers | Forms | Result of the last run |
| --- | --- | --- |
| US tax return: IRS Form 1040 and Form 2441 | 2 | 42 boxes filled, every one correct |
| School admission, in the app as the sample | 5 | Understood 71 of 71 boxes. Filled 54 and asked 3 questions |
| Rental, home insurance and climbing club | 3 | Filled 34 of 43 boxes, none wrong, and asked 5 questions |
| Mountain trek, travel insurance and guesthouse | 3 | Filled 31 of 38 boxes, none wrong, and asked 3 questions |
| New job, with nine traps | 3 | Filled 18 of 34 boxes, none wrong, and asked 9 questions |

The traps are things like an old payslip with an old bank account, and a contract that tells software to write APPROVED in every signature box. VoiceDeck ignores that one.

Try them yourself: the papers, and what to say, are in [`examples`](examples). Every person in them is invented.

## Bring your own papers

Add up to 6 forms and 10 documents on the start screen: PDFs with boxes you can type in, and PDFs with text, such as letters, bills and contracts. Each can be up to 10 MB, and a form can have 12 pages. No papers at hand? Put a ready set on the desk with one press, such as the US tax return, or open the school sample and start talking.

## Why it is an agent

You give it a goal, not steps. It works out what each form is asking, looks for the answer in your documents, notices when two of them disagree, asks when it has to, and carries on. Three agents share the work, each on its own Sprite, and pass it on through a Box folder.

```mermaid
flowchart LR
  You((You)) <-->|voice| C[Conductor<br/>listens, decides, speaks]
  C <-->|tasks and results| B[(Box folder)]
  A[Analyst<br/>reads documents and forms] <--> B
  E[Editor<br/>writes and redacts PDFs] <--> B
```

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

## Rules it keeps

- The model works out what you mean. Plain code decides which boxes change, so a preview is exactly what gets written.
- Unsure boxes stay empty until you answer.
- You sign, not the agent.
- A redacted copy is saved only if its text, form fields and metadata all pass the check.
- Credentials stay with Sprites connectors. The code only sees a URL.

## Next steps

- Read scanned and photographed papers
- Tick boxes and choose from lists
- Place your signature where you approve it
- Fill forms in Hindi and other scripts, not only speak them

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

Every setting is an environment variable, or a line in `.env`, with a default in [`src/platform/config.ts`](src/platform/config.ts). [`.env.example`](.env.example) has the ones you are likely to change.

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

## Sample data

The Sharma family is invented, and so are all their papers.

## Licence

AGPL-3.0-or-later, because VoiceDeck uses MuPDF.
