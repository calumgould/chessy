import { type ReactNode, useCallback, useState } from 'react'

import { NotificationBanner, Portal } from '@/components/ui'

import NotificationContext from './NotificationContext'

export { NotificationContext }

const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const [notification, setNotification] = useState<{ message: string } | null>(null)

  const notify = useCallback((message: string) => setNotification({ message }), [])

  return (
    <NotificationContext.Provider value={notify}>
      <Portal.Host>{children}</Portal.Host>

      {notification ? (
        <NotificationBanner
          message={notification.message}
          onDismiss={() => setNotification(null)}
        />
      ) : null}
    </NotificationContext.Provider>
  )
}

export default NotificationProvider
