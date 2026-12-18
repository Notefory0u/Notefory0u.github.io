// Use the same idle pose and four walking frames as the desktop mascot.
(() => {
  const grid = document.querySelector('.games.js-games')
  if (!grid) return
  const path = document.createElement('span')
  path.className = 'guide-path'
  path.setAttribute('aria-hidden', 'true')
  const guide = document.createElement('span')
  guide.className = 'game-guide'
  path.append(guide)
  grid.append(path)

  const translate = (x,y) => `translate3d(${x}px,${y}px,0)`
  let leap, current
  function follow(animate) {
    const active = grid.querySelector('.game[aria-pressed=true]')
    if (!active || (animate && current === active)) return
    const from = new DOMMatrix(getComputedStyle(guide).transform)
    const size = guide.offsetHeight
    const x = Math.round(Math.min(grid.clientWidth - size, active.offsetLeft + active.offsetWidth * .75 - size/2))
    // On two rows, stay inside the lower thumbnail to leave the title above clear.
    const first = grid.querySelector('.game')
    const lower = active.offsetTop > first.offsetTop
    const y = active.offsetTop - (lower ? 6 : size - 1)
    const dx = x - from.e, dy = y - from.f
    const distance = Math.hypot(dx,dy)
    const travel = animate && current && !document.hidden
    current = active
    path.style.setProperty('--first-row', (first.offsetTop + first.offsetHeight) + 'px')
    leap?.cancel()
    guide.classList.remove('running')
    guide.style.transform = translate(x,y)
    if (!travel || distance < 2) return

    const duration = Math.min(780, 270 + distance * .57)
    const height = lower && Math.abs(dy) < 3 ? 4 : Math.min(size * .66, 12 + distance * .08) + Math.abs(dy) * .32
    guide.style.setProperty('--facing', dx < 0 ? '-1' : '1')
    guide.classList.add('running')
    // Keep forward speed through the top of the arc, even on a change of row.
    const arc = Array.from({length:17}, (_,i) => {
      const t = i / 16
      return { transform:translate(from.e + dx * t, from.f + dy * t - 4 * height * t * (1-t)) }
    })
    leap = guide.animate(arc, { duration })
    leap.onfinish = () => {
      if (leap.playState === 'finished') guide.classList.remove('running')
    }
  }

  const align = () => follow(false)
  align()
  new MutationObserver(() => follow(true)).observe(grid, {
    subtree:true, attributes:true, attributeFilter:['aria-pressed']
  })
  const resize = new ResizeObserver(align)
  resize.observe(grid)
  resize.observe(guide)
  document.addEventListener('visibilitychange', align)
})()
