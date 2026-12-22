import LookingDino from './LookingDino'
import MainButton from './MainButton'

const digits = 'bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent'

/**
 * The 404: the zero has gone missing and the dino is looking for it, or (`zero`) the number is
 * whole and the dino looks about under it. The heading is the plain sentence; a page gives it as its h1.
 */
export default function NotFoundPiece({ zero = false, heading: Heading = 'h2' }: { zero?: boolean; heading?: 'h1' | 'h2' }) {
  return (
    <div data-not-found="" className="@container flex w-full max-w-md flex-col items-center text-center">
      {zero ? (
        <>
          <p aria-hidden="true" className={`text-7xl leading-none font-extrabold tracking-tight sm:text-8xl ${digits}`}>
            404
          </p>
          <span className="mt-3 flex w-full max-w-64 justify-center border-b border-cyan-400/30">
            <LookingDino />
          </span>
        </>
      ) : (
        <span aria-hidden="true" className="flex items-end justify-center gap-6 border-b border-cyan-400/30 px-1 text-7xl leading-[0.8] font-extrabold @[18rem]:gap-7 @[18rem]:px-4 @[18rem]:text-8xl @[18rem]:leading-[0.8] @sm:text-9xl @sm:leading-[0.8]">
          {/* The digits stand on the line, not a hair above it. */}
          <span className="translate-y-[0.03em] text-cyan-400">4</span>
          <LookingDino pixel={5} range={2} />
          <span className="translate-y-[0.03em] text-blue-500">4</span>
        </span>
      )}
      <Heading className="mt-6 text-2xl font-bold tracking-tight text-balance text-slate-50">
        <span className="sr-only">404. </span>
        Nothing in the lab at this address
      </Heading>
      <p className="mt-2 text-sm text-balance text-slate-300">The link may be old, or the page has moved.</p>
      <div className="mt-5">
        <MainButton href="/">Back to n8builds</MainButton>
      </div>
    </div>
  )
}
