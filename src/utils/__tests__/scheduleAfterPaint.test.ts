import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

it('waits for both a frame and a task, and rejects cancelled queued callbacks', () => {
  jest.useFakeTimers()

  let frame: FrameRequestCallback = () => {}
  const request = jest.spyOn(global, 'requestAnimationFrame').mockImplementation((callback) => {
    frame = callback

    return 1
  })
  const cancelFrame = jest.spyOn(global, 'cancelAnimationFrame').mockImplementation(() => {})
  const work = jest.fn()

  try {
    const cancel = scheduleAfterPaint(work)

    expect(work).not.toHaveBeenCalled()
    frame(0)
    expect(work).not.toHaveBeenCalled()
    jest.runAllTimers()
    expect(work).toHaveBeenCalledTimes(1)
    cancel()

    const cancelNext = scheduleAfterPaint(work)

    cancelNext()
    frame(0)
    jest.runAllTimers()
    expect(work).toHaveBeenCalledTimes(1)
  } finally {
    request.mockRestore()
    cancelFrame.mockRestore()
    jest.useRealTimers()
  }
})
