import type { init } from '@sentry/nextjs'

type DataCollection = NonNullable<NonNullable<Parameters<typeof init>[0]>['dataCollection']>

/**
 * What Sentry collects, spelled out for every runtime (browser, Node, edge).
 *
 * Sentry v11 replaced `sendDefaultPii` with `dataCollection`, and its defaults
 * depend on whether the option is set at all, so every category is set here:
 * the visitor's IP and user fields, headers and query parameters (disclosed in
 * the privacy policy), and no HTTP bodies, cookies, stack frame locals,
 * database query values, GraphQL data or AI inputs and outputs. There is no way
 * to ask for more per runtime, on purpose: a body is what a visitor typed in a
 * form. lib/sentry-scrub.ts then takes the private codes out of addresses.
 */
export function dataCollection(): DataCollection {
  return {
    userInfo: true,
    cookies: false,
    httpHeaders: true,
    urlQueryParams: true,
    httpBodies: [],
    stackFrameVariables: false,
    databaseQueryData: false,
    graphQL: { document: false, variables: false },
    genAI: { inputs: false, outputs: false },
  }
}
