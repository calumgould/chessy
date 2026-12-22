import { createContext } from 'react'

const NotificationContext = createContext<((message: string) => void) | null>(null)

export default NotificationContext
