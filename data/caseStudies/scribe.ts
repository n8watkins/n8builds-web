import type { CaseStudy } from './types'

/**
 * Scribe's case study (owner, 2026-12-16: "a true case study", previewed at
 * /preview/case-study/scribe). Every fact is from Scribe's repository
 * (github.com/n8watkins/scribe) and true of its latest stable release, 0.22.0
 * (checked on its main, 2026-12-28):
 * - Live transcription: crates/scribe-core/src/incremental.rs (phrases cut at
 *   pauses, 300 ms of silence added, 15 s before falling back to the whole
 *   recording; a phrase at the cap is cut at the quietest point of its last 3 s),
 *   settings.rs (3 s pause by default, 0.2 to 10 s; 25 s cap for Whisper's ~30 s
 *   window), commits 0a74ffc (350 ms to 1 s, "I want to go. To the
 *   store." in OVERNIGHT_REPORT.md) and 5972fa2 (3 s, a setting), audio.rs
 *   (STOP_GRACE_MS 400) and output.rs (the 60 ms settle). The numbers are from
 *   docs/assessment-2026-10/lane4-features-perf.md (the owner's install, 0.8.0,
 *   base.en on the CPU, 1,273 logged dictations).
 * - The clipboard: crates/scribe-core/src/platform/windows/clipboard_loan.rs and
 *   output.rs (PASTE_READ_TIMEOUT 3 s, MIN_HOLD 400 ms, which readers count, a
 *   newer copy kept, the text left when no app reads it),
 *   issue #105 and pull request #108 (in 0.13.0), commit 517367b (every format
 *   saved), docs/EXPERIMENT_UIA_INSERT.md, and the README's privacy section.
 */
const REPO = 'https://github.com/n8watkins/scribe'
const AT = `${REPO}/blob/v0.22.0`

export const scribe: CaseStudy = {
  slug: 'scribe',
  build: 'scribe',
  title: 'Scribe: getting your words to the cursor',
  description:
    'How Scribe has your text ready the moment you let go of the key, and pastes it without losing what you had copied.',
  intro: [
    'Scribe is my dictation app for Windows. You hold Ctrl+Win, talk and let go, and whisper.cpp turns what you said into text on your own PC and puts it where your cursor is. Scribe never uploads audio.',
    'The trip from letting go of the key to text in the app you are typing in is where two of the harder problems in Scribe live: having the text ready right away, and pasting it without wrecking whatever you had copied. Here is how each one works, what I tried first, and what it still costs.',
  ],
  demoNote:
    'This is a copy of Scribe’s window running in your browser on sample data. Start a dictation to watch one go through it; there is no microphone, and nothing is sent anywhere.',
  problems: [
    {
      id: 'live-transcription',
      heading: 'Text that’s ready the moment you let go',
      blocks: [
        {
          kind: 'text',
          heading: 'Why it’s hard',
          paragraphs: [
            'Whisper transcribes a recording once it has all of it. If Scribe waited until you let go to start, the wait would grow with every second you talked, and a long dictation would leave you staring at the cursor.',
            'So Scribe transcribes while you talk. It cuts the recording into phrases at your pauses, and the speech model, kept loaded in the background, transcribes each phrase as soon as it is cut. When you let go, only the phrase you were in is left to do. The hard part is deciding where a phrase ends.',
          ],
        },
        {
          kind: 'text',
          heading: 'What I tried first',
          paragraphs: [
            'I cut a phrase after 350 ms of silence, and that was too eager. Whisper hears each phrase on its own, so it ends each one like a sentence, and every pause to think planted a period: “I want to go. To the store.” instead of “I want to go to the store.”',
            'Cutting every few seconds instead would split words in half and hand Whisper fragments, so the cut stayed at pauses and the pause got longer: 1 second, then 3 seconds, which is the default today. It’s a setting, from 0.2 to 10 seconds, for anyone who would rather trade punctuation for speed.',
          ],
        },
        {
          kind: 'flow',
          intro: 'What Scribe asks about each stretch of audio while you talk:',
          flow: {
            id: 'phrases',
            title: 'How Scribe decides where a phrase ends',
            start: 'audio',
            nodes: [
              { id: 'audio', kind: 'step', label: 'Audio comes in while you talk', next: 'pause' },
              { id: 'pause', kind: 'decision', label: 'Speech, then 3 s of quiet?', yes: 'cut', no: 'cap' },
              {
                id: 'cut',
                kind: 'step',
                label: 'Cut the phrase and transcribe it now',
                tone: 'good',
                outcome:
                  'The phrase is transcribed while you keep talking. When you let go, only the phrase you are in is left.',
              },
              { id: 'cap', kind: 'decision', label: 'Has the phrase reached 25 s?', yes: 'capcut', no: 'listen', straight: 'no' },
              {
                id: 'listen',
                kind: 'step',
                label: 'Keep listening',
                tone: 'neutral',
                outcome: 'The phrase keeps growing until you pause for 3 seconds or it reaches 25 seconds.',
              },
              {
                id: 'capcut',
                kind: 'step',
                label: 'Cut at the quietest moment',
                tone: 'fallback',
                outcome:
                  'Whisper only hears about 30 seconds at a time, so a longer phrase would lose words. Scribe cuts at the quietest point of the last 3 seconds, usually between two words, but it can still split a sentence.',
              },
            ],
            legend: { good: 'Done early', neutral: 'Still listening', fallback: 'A fallback, with a cost' },
          },
        },
        {
          kind: 'scene',
          label: 'Watch the words build up in the window above',
          scene: 'live',
        },
        {
          kind: 'text',
          heading: 'What makes the joins clean',
          paragraphs: [
            'Each phrase gets 300 ms of silence added to its end, because Whisper tends to drop the last word when audio stops abruptly, and the text so far goes to Whisper as context for the next phrase. If anything fails, or the phrases still aren’t done 15 seconds after you let go, Scribe falls back to transcribing the whole recording: slower, but no words lost.',
          ],
        },
        {
          kind: 'stats',
          items: [
            { value: '432 ms', label: 'median wait for the last phrase once recording stops' },
            { value: '749 ms', label: 'or less, for 9 in 10 dictations' },
            { value: '1,273', label: 'dictations in the log' },
          ],
          note: 'From Scribe’s own log on my PC, read in October 2026 for a review of the code (Scribe 0.8.0, the base.en model on the CPU). Length barely mattered: the median was 456 ms for dictations under 3 seconds and 418 ms for those over 30.',
        },
        {
          kind: 'text',
          heading: 'What it costs',
          paragraphs: [
            'Those numbers aren’t everything you feel. The same review timed the whole trip from letting go to text in the app at about a second, and about 40% of it was two fixed waits, not Whisper: 400 ms that keeps recording after you let go to catch your last word, and 60 ms for the clipboard to settle before pasting. Both are still in today’s release.',
            'The 3 second pause has its own price: if you talk to the end without stopping for 3 seconds, your whole last stretch is the phrase left at the end, up to 25 seconds of it.',
          ],
        },
        {
          kind: 'links',
          heading: 'In the code',
          items: [
            { label: 'incremental.rs: cutting and joining the phrases', href: `${AT}/crates/scribe-core/src/incremental.rs` },
            { label: 'The commit that moved the cut from 350 ms to 1 s', href: `${REPO}/commit/0a74ffcfd86d0715ba2fa75e5bb2c21139cbfaeb` },
            { label: 'The commit that made it 3 s and a setting', href: `${REPO}/commit/5972fa2dac4f2c5114798a9aedce6f55ed292b15` },
          ],
        },
      ],
    },
    {
      id: 'clipboard',
      heading: 'Pasting without losing what you had copied',
      blocks: [
        {
          kind: 'text',
          heading: 'Why it’s hard',
          paragraphs: [
            'Scribe types into other apps the way you would: it puts the text on the clipboard and presses Ctrl+V. That would wipe whatever you had copied, so Scribe saves your clipboard first and puts it back afterwards. The hard part is knowing when afterwards is.',
            'Windows doesn’t tell you when an app reads the clipboard. Its change counter only moves when something writes to it.',
          ],
        },
        {
          kind: 'text',
          heading: 'What I tried first',
          paragraphs: [
            'Skipping the clipboard altogether. Typing the text out as keystrokes works, but in chat apps, browsers and Electron apps you can watch it stream in a character at a time; it stays as the Type it out setting for apps that block pasting. Windows UI Automation can set a text field directly, but only by replacing everything in it, and browsers and Electron apps often don’t offer it at all, so that stayed an experiment.',
            'My first restore saved only text, so an image or files you had copied were gone after a dictation. Now Scribe saves every format on the clipboard as raw bytes.',
            'It also put the clipboard back on a timer, 180 ms after pressing Ctrl+V. When the app in front was slow to handle the keystroke (a busy PC, a big Electron app, a remote desktop), it read the clipboard after the restore and pasted your old clipboard instead of the dictation, and nothing reported a failure. Scribe’s Windows end-to-end test in CI caught it: the target box got the old clipboard text while the log said the paste had worked.',
          ],
        },
        {
          kind: 'text',
          heading: 'What I built',
          paragraphs: [
            'Scribe now uses delayed rendering. It tells Windows the clipboard holds text but doesn’t put the text there yet, a promise. The first app that asks for it makes Windows send Scribe a `WM_RENDERFORMAT` message, and Scribe hands the text over right then. That request is the signal that the paste was read, so Scribe gives the app a moment, at least 400 ms from the keystroke, and puts your clipboard back.',
            'Other programs ask too, like clipboard managers. Scribe turns away anyone who asks before it presses Ctrl+V. After that it hands the text to whoever asks, but when the request came from another program’s window, the text stays for the full 3 seconds, so a slow app still finds it.',
          ],
        },
        {
          kind: 'flow',
          intro: 'What happens after Scribe presses Ctrl+V for you:',
          flow: {
            id: 'clipboard-loan',
            title: 'How Scribe knows when to put your clipboard back',
            start: 'save',
            nodes: [
              { id: 'save', kind: 'step', label: 'Save everything on your clipboard', next: 'lend' },
              { id: 'lend', kind: 'step', label: 'Promise the text, press Ctrl+V', next: 'asked' },
              { id: 'asked', kind: 'decision', label: 'Did an app ask for the text?', yes: 'hand', no: 'copied' },
              { id: 'hand', kind: 'step', label: 'Hand it over, wait a moment', next: 'restore' },
              {
                id: 'restore',
                kind: 'step',
                label: 'Put your clipboard back',
                tone: 'good',
                outcome: 'The app pasted your dictation, and your clipboard is back as it was, images and files included.',
              },
              { id: 'copied', kind: 'decision', label: 'Did you copy something new?', yes: 'keep', no: 'timeout' },
              {
                id: 'keep',
                kind: 'step',
                label: 'Keep what you copied',
                tone: 'good',
                outcome: 'Something newer is on the clipboard, and putting the old one back would wipe it, so Scribe leaves it.',
              },
              {
                id: 'timeout',
                kind: 'step',
                label: 'After 3 s, leave the text there',
                tone: 'fallback',
                outcome: 'No app read the text. It stays on the clipboard, since it’s nowhere else you can see, and Scribe tells you to press Ctrl+V.',
              },
            ],
            legend: { good: 'Your clipboard is safe', fallback: 'A fallback, with a cost' },
          },
        },
        {
          kind: 'text',
          heading: 'What it costs',
          paragraphs: [
            'A hidden window on its own thread, for as long as Scribe runs. Windows sends that message while the reading app waits inside its clipboard call, so the thread that pressed Ctrl+V and is waiting for the read can’t be the one answering it.',
            'When no app reads the text within 3 seconds, the dictation takes the place of what you had copied. The borrowed text is marked so Windows clipboard history and cloud clipboard sync skip it. Waiting for the read shipped in Scribe 0.13.0.',
          ],
        },
        {
          kind: 'links',
          heading: 'In the code',
          items: [
            { label: 'clipboard_loan.rs: lending the clipboard to one paste', href: `${AT}/crates/scribe-core/src/platform/windows/clipboard_loan.rs` },
            { label: 'Issue #105: the old clipboard pasted instead of the dictation', href: `${REPO}/issues/105` },
            { label: 'Pull request #108: wait for the read, not a timer', href: `${REPO}/pull/108` },
            { label: 'The UI Automation experiment', href: `${AT}/docs/EXPERIMENT_UIA_INSERT.md` },
          ],
        },
      ],
    },
  ],
  closing: 'Scribe is free and open source under the MIT license, and everything above is in its repository.',
  source: { label: 'Scribe on GitHub', href: REPO },
}
