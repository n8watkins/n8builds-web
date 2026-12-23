/**
 * Whether the site shows live streaming (owner, 2026-12-23: "let's just remove the twitch and
 * youtube streaming displayed for now"). The channels, the code and /live all stay.
 *
 * To bring it back, set this to true. That shows again: the Twitch and YouTube links wherever
 * the socials are listed (those data/socials.ts has enabled), the navbar's live Twitch link,
 * the footer's "Live" link, the corner live player and its checks of /api/live, the player on
 * the n8builds build page and the privacy page's paragraph about it; /live becomes indexable
 * again, and Twitch returns to the structured data.
 */
export const STREAMING_SHOWN: boolean = false
