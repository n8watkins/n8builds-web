import { FONT, NAVY, THEMES, type IssueDesign, type Theme } from '@/lib/newsletter/issue'

/**
 * The Kit email template each design needs (Kit: Send > Email Templates > New
 * > HTML). Kit has no API to make one, so the owner pastes it in: the preview
 * page shows it ready to copy. It paints the page, adds the footer Kit's
 * rules ask for (unsubscribe link and postal address, as Kit's variables),
 * and carries the dark colors. It is used only for these emails (POST_EMAIL's
 * templateId), so Kit's default stays as it is for anything written in Kit.
 * The emails still read right without it.
 *
 * Kit's variables: help.kit.com/en/articles/2810363.
 */

/** Dark colors for the light designs. `issue` is navy already and stays as it is. */
const DARK: Theme = { ...NAVY, card: '#0e182a' }

const darkRules = (t: Theme) => `@media (prefers-color-scheme: dark) {
  .e-page { background: ${t.page} !important; }
  .e-card { background: ${t.card} !important; }
  .e-band { background: #16233b !important; }
  .e-h { color: ${t.heading} !important; }
  .e-t { color: ${t.text} !important; }
  .e-m { color: ${t.muted} !important; }
  .e-a { color: ${t.accent} !important; }
  .e-l { border-color: ${t.line} !important; }
}`

const FOOTER = {
  why: 'You asked for new posts from n8builds.dev.',
  unsubscribe: 'Unsubscribe',
  profile: 'Update your profile',
} as const

export function kitTemplate(design: IssueDesign): string {
  const t = THEMES[design]
  const adapts = design !== 'issue'
  const small = `font-family:${FONT};font-size:13px;line-height:21px;color:${t.muted};`
  const footLink = (href: string, text: string) => `<a href="${href}" class="e-m" style="${small}text-decoration:underline;border-bottom:0;">${text}</a>`
  return `<style>
:root { color-scheme: ${adapts ? 'light dark' : 'dark'}; supported-color-schemes: ${adapts ? 'light dark' : 'dark'}; }
body { margin: 0; padding: 0; background: ${t.page}; -webkit-text-size-adjust: 100%; }
@media (max-width: 480px) {
  .e-title { font-size: ${design === 'digest' ? 20 : 27}px !important; line-height: ${design === 'digest' ? 26 : 33}px !important; }
}${design === 'digest' ? '\n@media (min-width: 481px) {\n  .e-thumb { width: 140px !important; }\n}' : ''}${adapts ? `\n${darkRules(DARK).replace('.e-page {', 'body, .e-page {')}` : ''}
</style>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${t.page}" class="e-page" style="background:${t.page};">
<tr><td>
{{ message_content }}
</td></tr>
<tr><td align="center" style="padding:14px 24px 36px;">
<p class="e-m" style="margin:0;${small}">${FOOTER.why}</p>
<p class="e-m" style="margin:4px 0 0;${small}">${footLink('{{ unsubscribe_url }}', FOOTER.unsubscribe)} &nbsp;&middot;&nbsp; ${footLink('{{ subscriber_preferences_url }}', FOOTER.profile)}</p>
<p class="e-m" style="margin:4px 0 0;${small}">{{ address }}</p>
</td></tr>
</table>`
}
