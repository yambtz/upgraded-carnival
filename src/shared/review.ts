import { z } from 'zod'
import { NOTE_MAX_LENGTH } from './constants.ts'

// Client code should only `import type` from this file, to keep Zod out of the bundle.

const NOTE_REQUIRED = 'Enter a review note.'

/** Anything but spaces, control characters and invisible ones such as zero-width spaces. */
const VISIBLE_CHARACTER = /[^\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/u

export const reviewRequestSchema = z.object(
  {
    note: z
      .string({
        error: (issue) =>
          issue.input === undefined ? NOTE_REQUIRED : 'The review note must be text.',
      })
      .trim()
      .regex(VISIBLE_CHARACTER, NOTE_REQUIRED)
      .max(NOTE_MAX_LENGTH, `Keep the review note to ${NOTE_MAX_LENGTH} characters or fewer.`),
  },
  'The request must be a JSON object with a note.',
)

export type ReviewRequest = z.infer<typeof reviewRequestSchema>
