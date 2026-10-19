import { z } from 'zod'

export const moveFeedbackSettingSchema = z.enum(['moveSounds', 'moveHaptics'])

export const booleanSettingSchema = z.boolean()

export const autoplayIntervalSchema = z.number().int().min(250).max(2000).multipleOf(250)
