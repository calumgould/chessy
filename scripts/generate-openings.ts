import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { Chess } from 'chess.js'

const directory = resolve('assets/openings/lichess')
const provenance = JSON.parse(readFileSync(resolve(directory, 'provenance.json'), 'utf8')) as {
  commit: string
  files: Record<string, string>
}
const nodes: [parent: number, uci: string, eco?: string, name?: string][] = []
const prefixes = new Map<string, number>()
let rows = 0

for (const [file, checksum] of Object.entries(provenance.files)) {
  const bytes = readFileSync(resolve(directory, file))

  if (createHash('sha256').update(bytes).digest('hex') !== checksum) {
    throw new Error(`Opening source checksum mismatch: ${file}`)
  }

  if (!file.endsWith('.tsv')) {
    continue
  }

  const [header, ...lines] = bytes.toString('utf8').trimEnd().split('\n')

  if (header !== 'eco\tname\tpgn') {
    throw new Error(`Unexpected opening source header: ${file}`)
  }

  for (const [index, line] of lines.entries()) {
    const [eco, name, pgn, extra] = line.split('\t')
    const chess = new Chess()

    if (!/^[A-E]\d{2}$/.test(eco) || !name || !pgn || extra !== undefined) {
      throw new Error(`Invalid opening row: ${file}:${index + 2}`)
    }

    try {
      chess.loadPgn(pgn, { strict: true })
    } catch {
      throw new Error(`Illegal opening PGN: ${file}:${index + 2}`)
    }

    const moves = chess.history({ verbose: true })

    if (!moves.length || chess.getHeaders().SetUp || chess.getHeaders().FEN) {
      throw new Error(`Nonstandard opening row: ${file}:${index + 2}`)
    }

    let parent = -1
    let prefix = ''

    for (const move of moves) {
      prefix += ` ${move.lan}`

      let node = prefixes.get(prefix)

      if (node === undefined) {
        node = nodes.length
        nodes.push([parent, move.lan])
        prefixes.set(prefix, node)
      }

      parent = node
    }

    const node = nodes[parent]

    if (node[2] && (node[2] !== eco || node[3] !== name)) {
      throw new Error(`Conflicting opening names: ${file}:${index + 2}`)
    }

    node[2] = eco
    node[3] = name
    rows += 1
  }
}

const output = `${JSON.stringify({ commit: provenance.commit, rows, nodes })}\n`
const target = resolve('assets/openings/index.json')

if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== output) {
    throw new Error('Opening index is stale; run node scripts/generate-openings.ts')
  }
} else {
  writeFileSync(target, output)
}

console.log(
  `${rows} legal rows; ${nodes.length} UCI prefixes; ${Buffer.byteLength(output)} bytes; SHA-256 ${createHash('sha256').update(output).digest('hex')}`
)
