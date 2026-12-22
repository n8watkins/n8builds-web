/** mailroom refused the send (`code`: cap_app_day, rate_limited, suppressed, ...). */
export class EmailRefusedError extends Error {
  constructor(readonly code: string) {
    super(`mailroom refused the email: ${code}`)
    this.name = 'EmailRefusedError'
  }
}
