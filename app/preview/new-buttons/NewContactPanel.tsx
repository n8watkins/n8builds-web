'use client'
import ContactPanel, { type ContactPanelProps } from '@/components/ContactForm/ContactPanel'
import NewContactForm from './NewContactForm'

/** The site's own contact panel, with the new form inside. */
export default function NewContactPanel(props: ContactPanelProps) {
  return <ContactPanel {...props} Form={NewContactForm} />
}
