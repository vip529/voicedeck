/** The plan or key behind the model has nothing left for now. Trying again at once would not help. */
export class OutOfUsage extends Error {
  /** When there is more, as an ISO date, if the provider says so. */
  readonly resumesAt: string | null
  /** Nothing changes until someone adds money. */
  readonly outOfMoney: boolean
  constructor(resumesAt: string | null, outOfMoney = false) {
    super(`The model is out of usage${resumesAt ? ` until ${resumesAt}` : ''}.`)
    this.resumesAt = resumesAt
    this.outOfMoney = outOfMoney
  }
}
