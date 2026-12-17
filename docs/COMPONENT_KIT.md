# N8 Builds Component Kit

Start at `/preview/components`. **Components** is the list of building blocks. **Motion**
shows behaviors to try, one live stage at a time. Use the on-screen index to jump
or share the selected example's URL. Both views reuse the site's implementations.
Older direct links for the Build Loop and Live Dots still work.

| What you want | Where to start |
| --- | --- |
| A tag, a form field, a link, or a card | **Components**. Open **Code** for the React source and check its imports. |
| A loop using your own steps | **Motion → Build loop**. Edit and reorder the steps, then use **Copy HTML**. The result is a standalone HTML document. |
| Motion in a real context | Try the section rail, build log and title reveals, hero grid, footer currents, or the AI Kit dino. These use their site's real React components. |

The kit is a source library, not a separately published npm package. Most site
components use React, Tailwind and their linked styles. Some examples need a
local asset or parent wrapper; **Code** points to the source rather than claiming
that a single snippet includes those dependencies.

The library format takes inspiration from [Manaburn’s library](https://github.com/misty-step/manaburn/tree/master/kit/library):
a catalog separate from reusable source, a searchable index, one mounted live stage,
and shareable deep links. The Build Loop editor is our first equivalent of its variations controls.
Live Dots reuses its MIT-licensed field logic and credits Manaburn and Misty Step in the demo.
