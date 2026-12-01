// Types for imported image files. next-env.d.ts has the same line, but it is generated
// and not in the repo, so a type check on a fresh clone (CI) would not know them.
/// <reference types="next/image-types/global" />

declare global {
  var rateLimitCleanupInterval: NodeJS.Timeout | undefined
}

export {}