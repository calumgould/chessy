import { File, FileMode, Paths } from 'expo-file-system'

import app from '@/constants/app.json'
import readSharedPgnCopy, { deleteSharedPgnCopy } from '@/services/sharedPgnFile'
import type { DeleteSharedFile, ReadSharedFile } from '@/types/sharing'

export const deleteSharedPgnFile: DeleteSharedFile = uri => {
  deleteSharedPgnCopy(
    uri,
    Paths.appleSharedContainers[app.appGroupIdentifier]?.uri,
    path => new File(path)
  )
}

const readSharedPgnFile: ReadSharedFile = async (uri, limit) => {
  try {
    return await readSharedPgnCopy(
      uri,
      limit,
      Paths.appleSharedContainers[app.appGroupIdentifier]?.uri,
      path => {
        const file = new File(path)

        return {
          info: () => file.info(),
          open: () => file.open(FileMode.ReadOnly),
          delete: () => file.delete(),
        }
      }
    )
  } catch {
    throw new Error('Could not read the shared PGN attachment')
  }
}

export default readSharedPgnFile
