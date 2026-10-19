const playerName = (name: string | null | undefined): string | null => {
  const trimmed = name?.trim()

  return trimmed && trimmed !== '?' ? trimmed : null
}

export default playerName
