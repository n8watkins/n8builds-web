export const NO_ANSWER = 'The server did not answer. Your message is still here.'

/** Long enough for the light to go round once. */
const WAIT_MS = 2800

/**
 * A send that goes nowhere: it waits, then says whether it "went out". At `?send=fail` the first
 * try of each message fails and the next one works.
 */
export function playedSend(): () => Promise<boolean> {
  let failed = false
  return async () => {
    await new Promise((done) => setTimeout(done, WAIT_MS))
    failed = !failed && new URLSearchParams(window.location.search).get('send') === 'fail'
    return !failed
  }
}
