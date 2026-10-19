import metadata from '@modules/chessy-stockfish/engine.json'

const stockfish = {
  displayName: metadata.displayName,
  reviewVersion: `${metadata.displayName} (${metadata.tag} ${metadata.commit})`,
} as const

export default stockfish
