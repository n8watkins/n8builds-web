// Generates the Loadout's icon sprite and the modules that use it.
// Run: node scripts/gen-loadout-sprite.mjs   (add --check to fail when the files are stale)
//
// The Loadout (the homepage's and /loadout) shows about 130 brand marks and
// glyphs. Inlined, every one repeated its path data in the page's HTML and again
// in the RSC payload, about 170 KB on /loadout. They are one SVG sprite now, a
// hashed static file the browser keeps for a year, and each icon is a small
// `<svg><use href="...#Name"/></svg>`.
//
// To add an icon: add its react-icons name to ICONS below, run this script and
// commit the three files it writes:
//   lib/icon-sprite/loadout-sprite.svg    the sprite, one <symbol> per icon
//   lib/icon-sprite/icons.generated.tsx   the icons as drop-in components (same
//                                         names as in react-icons)
//   lib/icon-sprite/swap.generated.ts     original component -> sprite component,
//                                         for icons that live in shared data
//                                         files (data/stack.tsx) we cannot edit
//
// Icons that are animated or recolored per part (components/ui/PartIcons.tsx)
// and the page chrome (arrows, external-link marks) stay inline.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)

/** react-icons module -> the icons of it the Loadout uses. */
export const ICONS = {
  'react-icons/bs': ['BsOpenai'],
  'react-icons/fa6': ['FaAws', 'FaWindows'],
  'react-icons/vsc': ['VscVscode'],
  'react-icons/lu': [
    'LuAccessibility',
    'LuArchive',
    'LuAudioWaveform',
    'LuBox',
    'LuChartColumn',
    'LuCircuitBoard',
    'LuCpu',
    'LuDatabase',
    'LuGauge',
    'LuGlobe',
    'LuHardDrive',
    'LuImage',
    'LuKeyRound',
    'LuKeyboard',
    'LuLaptop',
    'LuLayers',
    'LuMail',
    'LuMemoryStick',
    'LuMic',
    'LuNetwork',
    'LuNewspaper',
    'LuRecycle',
    'LuShieldCheck',
    'LuShip',
    'LuSparkles',
    'LuTag',
    'LuTrees',
  ],
  'react-icons/si': [
    'SiAcer',
    'SiAmd',
    'SiAnthropic',
    'SiBetterauth',
    'SiBrevo',
    'SiBun',
    'SiClaude',
    'SiClerk',
    'SiCloudflare',
    'SiCloudflareworkers',
    'SiDrizzle',
    'SiEsbuild',
    'SiEslint',
    'SiFirebase',
    'SiGit',
    'SiGithub',
    'SiGithubactions',
    'SiGoogle',
    'SiGoogleanalytics',
    'SiGooglechrome',
    'SiGooglecloud',
    'SiGooglegemini',
    'SiHono',
    'SiHuggingface',
    'SiLucide',
    'SiNeovim',
    'SiNextdotjs',
    'SiNodedotjs',
    'SiPnpm',
    'SiPostgresql',
    'SiPrettier',
    'SiPython',
    'SiRadixui',
    'SiRazer',
    'SiReact',
    'SiRender',
    'SiResend',
    'SiRust',
    'SiSamsung',
    'SiSanity',
    'SiSentry',
    'SiShadcnui',
    'SiSqlite',
    'SiStripe',
    'SiSubstack',
    'SiTailwindcss',
    'SiTauri',
    'SiTmux',
    'SiTurso',
    'SiTypescript',
    'SiUbuntu',
    'SiUpstash',
    'SiVercel',
    'SiVite',
    'SiVitest',
    'SiX',
    'SiYoutube',
    'SiZod',
    'SiZsh',
  ],
}

const FILL = 'stroke="currentColor" fill="currentColor" stroke-width="0"'
const STROKE = 'stroke="currentColor" fill="none" stroke-width="2"'

/** The sprite and the two modules, as { path: text }. */
export function build() {
  const symbols = []
  const exportLines = []
  const imports = []
  const swapPairs = []
  for (const [mod, names] of Object.entries(ICONS)) {
    const lib = require(mod)
    const sorted = [...names].sort()
    imports.push(`import { ${sorted.join(', ')} } from '${mod}'`)
    for (const name of sorted) {
      if (!lib[name]) throw new Error(`${mod} has no ${name}`)
      const html = renderToStaticMarkup(createElement(lib[name]))
      const m = /^<svg ([^>]*)>([\s\S]*)<\/svg>$/.exec(html)
      if (!m) throw new Error(`${name}: unexpected markup`)
      const [, attrs, inner] = m
      const viewBox = /viewBox="([^"]+)"/.exec(attrs)?.[1]
      if (!viewBox) throw new Error(`${name}: no viewBox`)
      const role = /role="img"/.test(attrs)
      const kind = attrs.startsWith(FILL) ? 'fill' : attrs.startsWith(STROKE) ? 'stroke' : null
      if (!kind) throw new Error(`${name}: unknown outer attributes: ${attrs}`)
      if (kind === 'stroke' && !/stroke-linecap="round" stroke-linejoin="round"/.test(attrs)) throw new Error(`${name}: stroke icon without round caps`)
      if (/\bid=|url\(#/.test(inner)) throw new Error(`${name}: ids inside an icon would clash in the sprite`)
      symbols.push(`<symbol id="${name}" viewBox="${viewBox}">${inner}</symbol>`)
      exportLines.push(`export const ${name} = spriteIcon('${name}', '${kind}'${role ? ', true' : ''})`)
      swapPairs.push([name, mod])
    }
  }
  // The size is for Next's asset import, which reads a static svg's dimensions;
  // the symbols carry their own viewBoxes and nothing is drawn from the root.
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">\n${symbols.join('\n')}\n</svg>\n`
  const header = '// Generated by scripts/gen-loadout-sprite.mjs. Do not edit by hand.\n'
  const icons = `${header}import { spriteIcon } from './SpriteIcon'\n\n${exportLines.sort().join('\n')}\n`
  const swap =
    `${header}// Server only: it imports the original icons, so keep it out of client components.\n` +
    `import type { ComponentType } from 'react'\n` +
    `${imports.join('\n')}\nimport * as sprite from './icons.generated'\n\n` +
    `/** Each original react-icons component and the sprite icon that draws the same thing. */\n` +
    `export const SPRITE_SWAP = new Map<unknown, ComponentType<never>>([\n` +
    swapPairs.map(([name]) => `  [${name}, sprite.${name} as ComponentType<never>],`).join('\n') +
    `\n])\n`
  return {
    'lib/icon-sprite/loadout-sprite.svg': sprite,
    'lib/icon-sprite/icons.generated.tsx': icons,
    'lib/icon-sprite/swap.generated.ts': swap,
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const check = process.argv.includes('--check')
  let stale = false
  for (const [path, text] of Object.entries(build())) {
    if (check) {
      let current = ''
      try {
        current = readFileSync(path, 'utf8')
      } catch {}
      if (current !== text) {
        console.error(`stale: ${path}`)
        stale = true
      }
    } else {
      writeFileSync(path, text)
      console.log(`wrote ${path} (${text.length} bytes)`)
    }
  }
  if (stale) process.exit(1)
}
