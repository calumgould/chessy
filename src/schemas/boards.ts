import { z } from 'zod'

export const boardNameSchema = z.string().trim().min(1)

export const boardOrientationSchema = z.enum(['white', 'black'])

export const boardCursorSchema = z.number().nonnegative().refine(Number.isInteger)
