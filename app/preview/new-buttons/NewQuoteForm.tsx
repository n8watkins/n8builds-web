'use client'
import MainButton from '@/components/kit-parts/MainButton'
import QuoteForm, { type QuoteButton } from '@/components/sections/QuoteForm'
import { playedSend } from './playedSend'

const send = playedSend()
const post = async () =>
  (await send()) ? Response.json({}) : Response.json({ error: 'The server did not answer. Your email address is still here.' }, { status: 503 })

/** The form says how it went in words, so the button stays silent. Before hydration a press would reload the page. */
const Button: QuoteButton = ({ state, hydrated }) => (
  <MainButton type={hydrated ? 'submit' : 'button'} state={state} labels={{ busy: 'Sending', failed: 'Try again' }} silent className="shrink-0">
    Get my quote
  </MainButton>
)

/** The Tech for Pros ad's quote request with the main button. No site key: a send that goes nowhere needs no check. */
export default function NewQuoteForm() {
  return <QuoteForm turnstileSiteKey="" Button={Button} post={post} />
}
