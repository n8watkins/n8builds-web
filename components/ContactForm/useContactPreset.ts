import { useEffect, useRef } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { ContactFormData } from '@/lib/validations/contact'
import { CONTACT_PRESETS } from '@/lib/contactPresets'
import type { ContactPreset } from './ContactPanel'

/**
 * A preset link (lib/contactPresets.ts) starts the message, unless the
 * visitor has already typed one. Each request applies once.
 */
export function useContactPreset({ getValues, setValue }: UseFormReturn<ContactFormData>, preset: ContactPreset | null) {
  const applied = useRef(0)
  useEffect(() => {
    if (!preset || preset.n === applied.current) return
    applied.current = preset.n
    if (!getValues('message')?.trim()) setValue('message', CONTACT_PRESETS[preset.id].message, { shouldDirty: true })
  }, [preset, getValues, setValue])
}
