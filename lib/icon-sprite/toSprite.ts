import { createElement, isValidElement, type ReactElement } from 'react'
import { SPRITE_SWAP } from './swap.generated'

/**
 * An icon element with the sprite's version of the same icon: `<SiClaude .../>`
 * from react-icons becomes the sprite's `SiClaude` with the same props. For
 * icons held in data files shared with another repo (data/stack.tsx), which
 * cannot import the sprite icons themselves. Anything else comes back as it
 * was. Server components only: the swap table imports every original icon.
 */
export function toSprite(node: ReactElement): ReactElement
export function toSprite(node: ReactElement | undefined): ReactElement | undefined
export function toSprite(node: ReactElement | undefined): ReactElement | undefined {
  if (!isValidElement(node)) return node
  const Sprite = SPRITE_SWAP.get(node.type)
  if (!Sprite) return node
  return createElement(Sprite, { ...(node.props as object), key: node.key } as never)
}
