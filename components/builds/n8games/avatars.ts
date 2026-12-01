import type { StaticImageData } from 'next/image'
import nick from '@/public/people/nick-saraev.webp'
import type { AvatarKey } from '@/data/n8games/types'

/**
 * Credit pictures. Imported here, not named in the data, so each gets a
 * content-hashed URL like the rest of these pages' pictures (the data files
 * are also loaded by Playwright, which cannot import an image). Nick Saraev's
 * is the file the homepage "people I follow" list already uses.
 */
export const AVATARS: Record<AvatarKey, StaticImageData> = { nick }
