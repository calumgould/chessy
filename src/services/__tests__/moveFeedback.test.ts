import createMoveFeedback from '@/services/moveFeedback'

const deferred = () => {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })

  return { promise, resolve }
}

const fixture = () => {
  const player = {
    pause: jest.fn(),
    play: jest.fn(),
    seekTo: jest.fn(async () => {}),
    remove: jest.fn(),
  }
  const ports = {
    isActive: jest.fn(() => true),
    configureAudio: jest.fn(async () => {}),
    preload: jest.fn(async () => {}),
    createPlayer: jest.fn(() => player),
    haptic: jest.fn(async () => {}),
  }

  return { player, ports }
}

it('does not replay initialization or stale seeks, and releases all owned players', async () => {
  const { player, ports } = fixture()
  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  await Promise.resolve()
  await Promise.resolve()
  expect(player.play).not.toHaveBeenCalled()
  expect(ports.haptic).not.toHaveBeenCalled()

  const seek = deferred()

  player.seekTo.mockImplementationOnce(() => seek.promise)

  const pending = owner.emit({ sound: 'move', haptic: true })

  expect(ports.haptic).toHaveBeenCalledTimes(1)
  owner.dispose()
  seek.resolve()
  await pending
  expect(player.play).not.toHaveBeenCalled()
  expect(player.remove).toHaveBeenCalledTimes(3)
  await owner.emit({ sound: 'move', haptic: true })
  expect(ports.haptic).toHaveBeenCalledTimes(1)
})

it('never creates players after late initialization and rejects superseded sound completion', async () => {
  const { player, ports } = fixture()
  const configured = deferred()

  ports.configureAudio.mockImplementationOnce(() => configured.promise)

  const stale = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  stale.dispose()
  configured.resolve()
  await Promise.resolve()
  await Promise.resolve()
  expect(ports.createPlayer).not.toHaveBeenCalled()

  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  await Promise.resolve()
  await Promise.resolve()

  const seek = deferred()

  player.seekTo.mockImplementationOnce(() => seek.promise)

  const first = owner.emit({ sound: 'move', haptic: false })

  await owner.emit({ sound: 'capture', haptic: false })
  seek.resolve()
  await first
  expect(player.play).toHaveBeenCalledTimes(1)
  expect(ports.haptic).not.toHaveBeenCalled()
  owner.dispose()
})

it('honours independent opt-outs and treats failed audio and haptics as optional', async () => {
  const { player, ports } = fixture()
  const quiet = createMoveFeedback(ports, { moveSounds: false, moveHaptics: false })

  await quiet.emit({ sound: 'move', haptic: true })
  expect(ports.configureAudio).not.toHaveBeenCalled()
  expect(ports.haptic).not.toHaveBeenCalled()
  quiet.dispose()
  ports.configureAudio.mockImplementationOnce(async () => {
    throw new Error('no audio')
  })

  ports.haptic.mockImplementation(async () => {
    throw new Error('no haptics')
  })

  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  await Promise.resolve()
  await Promise.resolve()
  await expect(owner.emit({ sound: 'move', haptic: true })).resolves.toBeUndefined()
  expect(player.play).not.toHaveBeenCalled()
  owner.dispose()
})

it('checks focus/source ownership again after asynchronous seeks', async () => {
  const { player, ports } = fixture()
  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: false })

  await Promise.resolve()
  await Promise.resolve()

  const seek = deferred()

  player.seekTo.mockImplementationOnce(() => seek.promise)

  const pending = owner.emit({ sound: 'move', haptic: false })

  ports.isActive.mockReturnValue(false)
  seek.resolve()
  await pending
  expect(player.play).not.toHaveBeenCalled()
  owner.dispose()
})

it('consumes late preloads and removes their players without replaying stale feedback', async () => {
  const { player, ports } = fixture()
  const preloaded = deferred()

  ports.preload.mockImplementation(() => preloaded.promise)

  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  await Promise.resolve()
  expect(ports.preload).toHaveBeenCalledTimes(3)
  await owner.emit({ sound: 'move', haptic: true })
  expect(player.play).not.toHaveBeenCalled()
  expect(ports.haptic).toHaveBeenCalledTimes(1)
  owner.dispose()
  preloaded.resolve()
  await Promise.resolve()
  expect(ports.createPlayer).toHaveBeenCalledTimes(3)
  expect(player.remove).toHaveBeenCalledTimes(3)
  expect(player.play).not.toHaveBeenCalled()
  expect(ports.haptic).toHaveBeenCalledTimes(1)
})

it('falls back after preload failures without losing independent haptics', async () => {
  const { player, ports } = fixture()

  ports.preload.mockImplementation(async () => {
    throw new Error('preload failed')
  })

  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  await Promise.resolve()
  await Promise.resolve()
  await owner.emit({ sound: 'capture', haptic: true })
  expect(ports.createPlayer).toHaveBeenCalledTimes(3)
  expect(player.play).toHaveBeenCalledTimes(1)
  expect(ports.haptic).toHaveBeenCalledTimes(1)
  owner.dispose()
  expect(player.remove).toHaveBeenCalledTimes(3)
})

it('releases players after focus changes during preload, with sound opt-outs skipping preload', async () => {
  const { player, ports } = fixture()
  const preloaded = deferred()
  const quiet = createMoveFeedback(ports, { moveSounds: false, moveHaptics: true })

  await quiet.emit({ sound: 'move', haptic: true })
  expect(ports.preload).not.toHaveBeenCalled()
  expect(ports.createPlayer).not.toHaveBeenCalled()
  expect(ports.haptic).toHaveBeenCalledTimes(1)
  quiet.dispose()
  ports.preload.mockImplementation(() => preloaded.promise)

  const owner = createMoveFeedback(ports, { moveSounds: true, moveHaptics: true })

  await Promise.resolve()
  ports.isActive.mockReturnValue(false)
  preloaded.resolve()
  await Promise.resolve()
  expect(player.remove).toHaveBeenCalledTimes(3)
  await owner.emit({ sound: 'move', haptic: true })
  expect(player.play).not.toHaveBeenCalled()
  expect(ports.haptic).toHaveBeenCalledTimes(1)
  owner.dispose()
  expect(player.remove).toHaveBeenCalledTimes(3)
})
