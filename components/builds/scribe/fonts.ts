import localFont from 'next/font/local'

/**
 * The serif for the headings of Scribe's preview page (owner, 2026-12-16: the
 * page should look like Cantrip's, "aesthetic-wise": an editorial serif over a
 * plain sans). Newsreader, variable in weight and optical size, with its
 * italic for the one accented phrase per heading; bundled from
 * @fontsource-variable/newsreader 5.3.1 (Latin subset), SIL Open Font License
 * 1.1 (fonts/Newsreader-OFL.txt). Loaded by this page only.
 */
export const newsreader = localFont({
  src: [
    { path: './fonts/newsreader-latin-opsz-normal.woff2', style: 'normal', weight: '200 800' },
    { path: './fonts/newsreader-latin-opsz-italic.woff2', style: 'italic', weight: '200 800' },
  ],
  variable: '--font-scribe-serif',
  display: 'swap',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
})
