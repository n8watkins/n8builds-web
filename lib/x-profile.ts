/**
 * The owner's X profile as the blog shows it (the "Follow on X" card).
 *
 * X has no free API for follower counts, so the two numbers are typed in by
 * hand: update `following` and `followers` (and `asOf`) here, in this one
 * place, when they drift. Last checked against x.com/n8watkins on `asOf`.
 * The bio is the owner's own wording; keep it exactly.
 */
export const X_PROFILE = {
  name: 'n8',
  handle: 'n8watkins',
  url: 'https://x.com/n8watkins',
  /**
   * Shows X's blue check beside the name. The owner asked for it on
   * 2026-12-03; on that day the profile on X still offered "Get verified",
   * so this is his choice for the card, not a reading of the account's state.
   */
  verified: true as boolean,
  bio: 'using AI to making things I wish existed',
  following: 308,
  followers: 105,
  /** When the counts above were read off the profile. */
  asOf: '2026-12-01',
  /** His X profile picture, self-hosted (400x400). */
  avatar: '/brand/n8-x-avatar.jpg',
} as const
