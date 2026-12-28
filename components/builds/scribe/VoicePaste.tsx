import { FiArrowUpRight } from 'react-icons/fi'
import { SCRIBE_VOICE } from '@/data/scribe-page'
import { THEME, focusRing, serifHeading } from './theme'

/** "GPT-6.3 Astra" kept on one line: a browser may break it after its hyphen. */
const keepNames = (text: string) =>
  text.split(/(GPT-[\d.]+ \w+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  )

/**
 * What voice paste is for, and how it goes (owner, 2026-12-27: "explaining how
 * astra is multi modal"), right under the sample it can be tried on: what text
 * leaves out, which AI can listen, the three steps, and where it works.
 */
export default function VoicePaste() {
  const { heading, why, steps, where } = SCRIBE_VOICE
  return (
    <section
      id="voice-paste"
      aria-labelledby="voice-paste-heading"
      className={`scroll-mt-20 border-t ${THEME.line} py-24 sm:py-32 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16`}
      data-voice-paste
    >
      <h2 id="voice-paste-heading" className={`${serifHeading} text-[2.6rem] leading-none sm:text-6xl`}>
        {heading.lead} <em className="whitespace-nowrap text-scribe-accent">{heading.accent}</em>
      </h2>
      <div className="mt-7 lg:mt-1">
        <p className={`max-w-[38rem] text-lg leading-relaxed text-pretty sm:text-xl ${THEME.body}`}>{keepNames(why)}</p>
        <ol className={`mt-10 border-t ${THEME.line}`} data-voice-steps>
          {steps.map((step, i) => (
            <li key={step.do} className={`grid grid-cols-[2rem_minmax(0,1fr)] items-baseline border-b ${THEME.line} py-4 sm:grid-cols-[2.5rem_11rem_minmax(0,1fr)]`}>
              <span aria-hidden className={`${serifHeading} text-2xl leading-none text-scribe-quiet`}>
                {i + 1}
              </span>
              <span className="text-[1.05rem] font-semibold text-scribe-paper">{step.do}</span>
              <span className={`col-start-2 mt-1 text-[0.95rem] leading-relaxed text-pretty sm:col-start-3 sm:mt-0 ${THEME.body}`}>{step.then}</span>
            </li>
          ))}
        </ol>
        <dl className="mt-10 grid gap-x-12 gap-y-7 text-[0.95rem] leading-relaxed sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" data-voice-where>
          {where.map((item) => (
            <div key={item.term}>
              <dt className="font-semibold text-scribe-paper">{item.term}</dt>
              <dd className={`mt-1 text-pretty ${THEME.body}`}>
                {keepNames(item.detail)}
                {'link' in item ? (
                  <>
                    {' '}
                    <a
                      href={item.link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`rounded-sm font-semibold whitespace-nowrap text-scribe-accent underline decoration-scribe-accent/40 underline-offset-4 transition-colors hover:text-scribe-paper ${focusRing}`}
                    >
                      {item.link.label}
                      <FiArrowUpRight aria-hidden className="ml-0.5 inline h-3.5 w-3.5 align-[-2px]" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
