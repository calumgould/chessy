import { z } from 'zod'

export const moveFeedbackSettingSchema = z.enum(['moveSounds', 'moveHaptics'])

export const booleanSettingSchema = z.boolean()
