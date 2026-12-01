import localFont from 'next/font/local'

/*
 * The n8games pages' typefaces, served from this site (all SIL Open Font
 * License, from Fontsource 5.3.0; the licences sit beside the files in
 * fonts/, next to this file). Baloo 2 and Nunito are the family's own (the approved
 * preview), preloaded on every n8games page; each game page adds one heading
 * face of its own game's (gameFaces.ts), preloaded on that page alone.
 */

export const baloo = localFont({
  src: './fonts/baloo-2-latin-wght-normal.woff2',
  weight: '400 800',
  variable: '--font-n8g-display',
  display: 'swap',
  fallback: ['Arial Rounded MT Bold', 'Trebuchet MS', 'system-ui', 'sans-serif'],
})

export const nunito = localFont({
  src: './fonts/nunito-latin-wght-normal.woff2',
  weight: '200 1000',
  variable: '--font-n8g-text',
  display: 'swap',
  fallback: ['Segoe UI', 'system-ui', 'sans-serif'],
})
