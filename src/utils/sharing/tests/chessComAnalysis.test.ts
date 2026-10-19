import extractPgn, { chessComAnalysisUrl } from '@/utils/sharing/chessComAnalysis'

const page = (fields: string) => `<script>
  window.chesscom = window.chesscom || {};
  window.chesscom.analysis = {
    gameType: 'pgn',
    extraGameData: JSON.parse('{"retriesLocked":true}'),
    ${fields}
    savedAnalysisId: '',
  };
  window.chesscom.features = (window.chesscom.features || []).concat(['analysis']);
</script>`

it('normalizes shared analysis URLs without forwarding query parameters or fragments', () => {
  for (const path of ['Ab12', 'Ab12/', 'Ab12/analysis', 'Ab12/analysis/?source=share#board']) {
    expect(chessComAnalysisUrl(`https://chess.com/a/${path}`)).toBe(
      'https://www.chess.com/a/Ab12/analysis'
    )
  }
})

it.each([
  'http://www.chess.com/a/Ab12',
  'https://www.chess.com.evil.test/a/Ab12',
  'https://user@www.chess.com/a/Ab12',
  'https://www.chess.com:8443/a/Ab12',
  'https://www.chess.com/game/live/123',
  'https://www.chess.com/a/Ab12/../../game/live/123',
])('rejects unsupported destinations: %s', url => {
  expect(chessComAnalysisUrl(url)).toBeNull()
})

it('decodes the observed escaped PGN without running surrounding page scripts', () => {
  expect(
    extractPgn(page(String.raw`pgn: '\u005BWhite\u0020\u0022Player\u0022\u005D\n\n1. e4 e5 *',`))
  ).toBe('[White "Player"]\n\n1. e4 e5 *')

  expect(extractPgn(page(String.raw`pgn: '1. e4 {it\'s "quoted" \\ text} e5 *',`))).toBe(
    '1. e4 {it\'s "quoted" \\ text} e5 *'
  )
})

it('rejects blocked pages, ambiguous data and PGN expressions', () => {
  for (const html of [
    '<html>Cloudflare challenge</html>',
    page("pgn: '1. e4 *',") + page("pgn: '1. d4 *',"),
    page("pgn: '1. e4 *',\npgn: '1. d4 *',"),
    page("pgn: '1. e4' + ' e5 *',"),
    page('pgn: decodeGame(),'),
    page(String.raw`pgn: '\u00QQ',`),
  ]) {
    expect(() => extractPgn(html)).toThrow()
  }
})
