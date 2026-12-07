import { randomInt } from 'node:crypto'

/** No I, L, O, 0 or 1: a reference is read out loud on the phone. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const LENGTH = 6

/** The reference a guest sees, in the same `DUS-` shape the site generates. */
export const generateBookingReference = (): string => {
  let suffix = ''
  for (let index = 0; index < LENGTH; index += 1) {
    suffix += ALPHABET[randomInt(ALPHABET.length)]
  }
  return `DUS-${suffix}`
}
