import reference from '../../../../assets/openings/index.json'

type OpeningNode = [parent: number, uci: string, eco?: string, name?: string]

type OpeningReference = { eco: string; name: string } | { eco: null; name: null }

const nodes = reference.nodes as OpeningNode[]
const edges = new Map(nodes.map(([parent, uci], index) => [`${parent}:${uci}`, index]))

const matchOpeningPrefixes = (moves: readonly string[]): (OpeningReference | null)[] => {
  let parent: number | undefined = -1

  return moves.map((uci) => {
    parent = parent === undefined ? undefined : edges.get(`${parent}:${uci}`)

    if (parent === undefined) {
      return null
    }

    const [, , eco, name] = nodes[parent]

    return eco && name ? { eco, name } : { eco: null, name: null }
  })
}

export default matchOpeningPrefixes
