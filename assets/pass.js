// Shared card motion. The host page owns the selected plan and its price.
(() => {
  const pass = document.querySelector('.pass')
  if (!pass) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  new MutationObserver(() => {
    if (!reduced.matches) {
      pass.animate([{ rotate:'y -24deg', translate:'0 9px' },{ rotate:'y 0deg', translate:'0 0' }],
        {duration:420, easing:'cubic-bezier(.22,.74,.18,1)'})
    }
  }).observe(pass, { attributes:true, attributeFilter:['data-tier'] })
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const stage = document.querySelector('.pass-stage')
    stage.addEventListener('pointermove', ({clientX, clientY}) => {
      if (reduced.matches) return
      const {left, top, width, height} = stage.getBoundingClientRect()
      const x = (clientX-left)/width, y = (clientY-top)/height
      pass.style.setProperty('--tilt-x', (11-y*10) + 'deg')
      pass.style.setProperty('--tilt-y', (x*14-17) + 'deg')
      pass.style.setProperty('--shine', x*100+'%')
    })
    stage.addEventListener('pointerleave', () => pass.removeAttribute('style'))
  }

})()
