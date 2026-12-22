const scheduleAfterPaint = (work: () => void) => {
  let cancelled = false
  let task: ReturnType<typeof setTimeout> | undefined
  const frame = requestAnimationFrame(() => {
    // A task after the frame lets the loading view paint before synchronous work.
    task = setTimeout(() => {
      if (!cancelled) {
        work()
      }
    }, 0)
  })

  return () => {
    cancelled = true
    cancelAnimationFrame(frame)
    clearTimeout(task)
  }
}

export default scheduleAfterPaint
