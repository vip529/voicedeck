# VoiceDeck

**Fill once. Speak changes. Update everywhere.**

VoiceDeck fills a stack of PDF forms from the documents you already have. When something changes, you say it once, and every form is updated.

> "Change my phone number everywhere, but leave the emergency contact unchanged."

**[Try it live](https://voicedeck-conductor-cavky.sprites.app)**, no sign-in needed. You get a private desk. Start with the school forms, pick another sample such as the US tax return, or add your own PDFs. Chrome works best for talking, and you can type too.

![Five school forms. Seven phone number boxes are lit up and joined to the new number, and three emergency contact boxes are locked.](docs/one-sentence.png)

*One sentence, five forms. Seven boxes will change, and three stay, because there the number belongs to an emergency contact.*

Built for [Fly.io Hack-mas](https://fly.io/hackmas/) on three Sprites, with Box, Deepgram and Claude as connectors.

It is paperwork for people who can't or don't want to type: hands in dough, sore wrists, or a parent who would rather talk, in English or Hindi.

## What makes it different

- **One sentence, every form.** A change reaches every form that needs it, in place. The layout stays, and your blank original is never touched.
- **It knows what a box means.** "Father's mobile", "Payer mobile" and "Guardian contact" are the same number. An emergency contact is not, even when the digits match.
- **You see it before it happens.** Boxes that will change light up, boxes that stay say why, and nothing is written until you say "go ahead". "Undo that" takes it all back.
- **It asks when your papers disagree.** It shows both documents side by side and lets you choose. Unsure boxes stay empty until you answer.
- **The AI understands, plain code writes.** Code decides which boxes change and writes the PDF, so the preview is exactly what you get.

## What you can say

| You say | What happens |
| --- | --- |
| "Fill my forms." | Reads your documents, fills what it is sure of, and asks about the rest |
| "We moved. Our new address is 90 River Lane, Apt 12, Dayton, OH 45403. Change it everywhere." | Splits the address into street, city, state and ZIP code where a form wants it in pieces |
| "Make a copy for the transport office, without medical or financial details." | Blacks out the rest, then opens the copy again to prove the text is gone |
| "Explain to my mother in Hindi what is left." | A spoken walkthrough that moves to each box as it is mentioned |
| "पहला सिग्नेचर कहाँ करना है?" | Goes to the first signature box |

## Tested on real tax forms

We gave it the IRS's own blank Form 1040 and Form 2441 for 2024, and four papers of an invented family. It filled 42 boxes, every one correct, and left the tax sums to the person.

![The top of Form 1040, with names, social security numbers, address and children filled in](docs/form-1040.png)

| Other papers | Result |
| --- | --- |
| Five school forms | Understood 71 of 71 boxes, filled 54 and asked 3 questions |
| Rental, home insurance and climbing club | Filled 34 of 43, none wrong |
| Mountain trek, travel insurance and guesthouse | Filled 31 of 38, none wrong |
| New job, with traps such as an old payslip | Filled 18 of 34, none wrong, and asked 9 questions |

Every person in them is invented. The papers are in [`examples`](examples), so you can try them yourself.

## How it works

```mermaid
flowchart LR
  You((You)) <-->|voice| C[Conductor<br/>listens, decides, speaks]
  C <-->|tasks and results| B[(Box folder)]
  A[Analyst<br/>reads documents and forms] <--> B
  E[Editor<br/>writes and redacts PDFs] <--> B
```

Three agents, each on its own Sprite, work through one shared Box folder. **Box** holds the papers, the tasks and every past change. **Deepgram** listens and speaks. **Claude** reads the papers and understands what you say. All three are Sprites connectors, so the app never holds their keys.

Every visitor gets a private desk that no other visitor can open.

## Next steps

- Read scanned and photographed papers
- Tick boxes and choose from lists
- Place your signature where you approve it
- Write in Hindi and other scripts, not only speak them

## Run it yourself

With Node 22.18 or later and [Claude Code](https://code.claude.com/docs) signed in:

```sh
npm install
npm run local     # the whole app on http://localhost:8080
```

To put it on Fly.io, and for every setting, see [docs/SETUP.md](docs/SETUP.md).

AGPL-3.0-or-later, because VoiceDeck uses MuPDF.
