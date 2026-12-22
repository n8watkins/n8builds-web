'use client'
import { useState } from 'react'
import EmailReader, { Choice, type ReaderProps } from '../newsletter-email-2/EmailReader'

type Motion = 'animated' | 'still'

const extraFor = (motion: Motion): Record<string, string> => (motion === 'still' ? { motion } : {})

/** Round three: the reader, with the email's header moving or at rest. */
export default function DigestPreview({ docs, initialMotion, ...reader }: { docs: Record<Motion, string>; initialMotion: Motion } & Omit<ReaderProps, 'top' | 'extra' | 'doc'>) {
  const [motion, setMotion] = useState(initialMotion)
  const pick = (next: Motion) => {
    setMotion(next)
    const url = new URL(window.location.href)
    url.searchParams.delete('motion')
    for (const [key, value] of Object.entries(extraFor(next))) url.searchParams.set(key, value)
    window.history.replaceState(null, '', url)
  }
  return (
    <EmailReader
      {...reader}
      doc={docs[motion]}
      extra={extraFor(motion)}
      top={() => <Choice name="Header" value={motion} options={[['animated', 'Animated'], ['still', 'Still']]} onPick={pick} />}
    />
  )
}
