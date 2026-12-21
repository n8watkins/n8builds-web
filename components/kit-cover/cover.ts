/** The kit's name (a working name): change it here and it changes on the cover, the terms page and the tab. */
export const KIT_NAME = 'n8builds kit'

export const KIT_LINE = 'The components and motion behind n8builds.dev.'

export const REPO = 'https://github.com/n8watkins/n8builds-web'

/**
 * The cover's picture. To swap it, put the new files in `public/kit-cover/` and change the two paths (and sizes).
 *
 * - `wide`: screens wider than they are tall. 3:2, 2400x1600 or larger (1536x1024 at the least).
 * - `tall`: phones and upright tablets. 2:3, 1600x2400 or larger (1024x1536 at the least).
 *
 * PNG, JPEG, WebP and AVIF are resized for each screen; an SVG is served as it is.
 * The picture sits on the bottom edge and fills the screen, so the top or the sides get cropped. `focusX` is the part
 * to keep when the sides go: 0% is the left edge, 100% the right. The upper half fades into the navy behind the title,
 * so whatever matters belongs in the lower half.
 */
export const COVER_ART = {
  wide: { src: '/kit-cover/placeholder-wide.svg', width: 2400, height: 1600, focusX: '50%' },
  tall: { src: '/kit-cover/placeholder-tall.svg', width: 1200, height: 1800, focusX: '50%' },
}
