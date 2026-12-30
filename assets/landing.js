// The showroom uses screenshots from the app. Examples run in local dialogs only.
(() => {
  const practice = $('.practice')
  const activeSection = () => $('.tab.on').dataset.shot
  const motionDemo = $('.motion-demo')
  const frequency = $('#frequency')
  const lanes = $$('.lane')
  const stopMotion = () => motionDemo.getAnimations({subtree:true}).forEach(animation => {
    if (animation.effect.target.matches('.track i')) animation.cancel()
  })
  const drawTiming = (play = false) => {
    stopMotion()
    const format = new Intl.NumberFormat(LANG, { maximumFractionDigits:2 })
    $('.lane:last-child b').textContent = frequency.selectedOptions[0].text
    lanes.forEach((lane, i) => {
      const hz = i ? Number(frequency.value) : 60
      $('.timing span', lane).textContent = format.format(1000/hz) + (LANG === 'en' ? ' ms' : ' мс')
      // One third of a second of motion shown over four seconds.
      const steps = hz/3
      lane.style.setProperty('--steps', steps)
      if (play) $('.track i', lane).animate([{left:'0%'}, {left:'100%'}], {
        duration:4000, easing:'steps(' + steps + ')', fill:'forwards'
      })
    })
  }
  frequency.addEventListener('change', () => drawTiming(true))
  $('.motion-start').addEventListener('click', () => drawTiming(true))
  motionDemo.addEventListener('close', stopMotion)
  const openTrial = id => {
    if (id === 'monitor') {
      motionDemo.showModal()
      drawTiming(true)
      return
    }
    if (id === 'game') {
      demo.showModal()
      demo.scrollTop = 0
      return
    }
    if (id === 'tools' && tgames.some(g => g.id === 'cs2')) pickTools('cs2')
    pickTab(id)
    practice.showModal()
    practice.scrollTop = 0
  }
  $$('[data-try]').forEach(button => {
    button.addEventListener('click', () => openTrial(button.dataset.try))
  })
  $('.try-tab').addEventListener('click', () => openTrial(activeSection()))
  for (const dialog of $$('dialog')) {
    $('.dismiss', dialog).addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return
      const {top, left, bottom, right} = dialog.getBoundingClientRect()
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close()
    })
  }
  const photo = $('.zen-preview-image')
  const zoom = $('button', photo)
  zoom.addEventListener('click', event => {
    const enlarge = zoom.getAttribute('aria-pressed') !== 'true'
    const rect = zoom.getBoundingClientRect()
    const x = event.detail ? (event.clientX - rect.left) / rect.width : .5
    const y = event.detail ? (event.clientY - rect.top) / rect.height : .5
    zoom.setAttribute('aria-pressed', String(enlarge))
    photo.scrollTo(x * zoom.clientWidth - photo.clientWidth / 2, y * zoom.clientHeight - photo.clientHeight / 2)
  })
  const browse = id => {
    zoom.setAttribute('aria-pressed', 'false')
    choices.find(button => button.dataset.view === id).click()
    preview.showModal()
    preview.scrollTop = 0
  }
  $('.show-gallery').addEventListener('click', () => browse(activeSection()))
  $('.screen').addEventListener('click', () => browse(activeSection()))
  $('.game-screen').addEventListener('click', () => browse('settings'))
  preview.addEventListener('keydown', e => {
    if (zoom.getAttribute('aria-pressed') === 'true' && zoom.contains(e.target)) return
    const step = { ArrowRight:1, ArrowLeft:-1 }[e.key]
    if (!step) return
    e.preventDefault()
    const index = screens.findIndex(screen => !screen.hidden)
    choices[(index + step + choices.length) % choices.length].click()
  })

  // Match guestPlans in the checkout. Only a missing RPC or an empty v2
  // catalogue permits a legacy lookup. Never fill gaps with Preview prices.
  async function publicRates(expected) {
    const signal = AbortSignal.timeout(8000)
    const request = (path, init) => fetch(SB + '/rest/v1/' + path, {
      signal, credentials:'omit', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
      headers:{apikey:KEY, 'content-type':'application/json'}, ...init,
    })
    const rpc = await request('rpc/zenith_public_plans', { method:'POST', body:'{}' })
    if (!rpc.ok && rpc.status !== 404) throw Error('catalog')
    const rows = rpc.ok ? await rpc.json() : []
    if (!Array.isArray(rows)) throw Error('catalog')
    if (rows.length) {
      const current = rows.length === 2 && ['plus','pro'].every(tier => rows.some(p =>
        p?.id === tier + '30' && p.tier === tier && p.catalogVersion === 2 && !p.once &&
        p.active !== false && p.days === 30 && p.price_rub === expected[tier]))
      if (!current) throw Error('catalog')
      return Object.fromEntries(rows.map(p => [p.tier, p.price_rub]))
    }
    const response = await request('plans?select=id,title,days,price_rub,once&active=eq.true&order=sort,days')
    if (!response.ok) throw Error('catalog')
    const plans = await response.json()
    if (!Array.isArray(plans)) throw Error('catalog')
    const paid = plans.filter(p => !p.once && p.active !== false && p.id !== 'trial')
    const offer = paid[0]
    if (!offer || offer.days !== 30 || paid.some(p => !p.id || p.tier != null || ['plus30','pro30'].includes(p.id)) ||
        !Number.isFinite(offer.price_rub) || offer.price_rub < 1 || Number(offer.price_rub.toFixed(2)) !== offer.price_rub)
      throw Error('catalog')
    return { pro:offer.price_rub }
  }

  const pass = $('.pass')
  const cabinet = $('.plan-account')
  const note = $('#catalog-note')
  const hint = note.textContent
  const retry = $('.retry-catalog')
  const expected = Object.fromEntries($$('[data-monthly]').map(el => [el.dataset.monthly, Number(el.dataset.expected)]))
  const membership = $('#pro .wrap')
  function choose(button) {
    const tier = button.dataset.plan
    if (button.hidden) return
    const free = tier === 'free'
    $$('[data-plan]').forEach(el => el.setAttribute('aria-pressed', String(el === button)))
    $$('.membership .plan').forEach(el => { el.hidden = el.id !== 'benefits-' + tier })
    $$('[data-price]').forEach(el => { el.hidden = el.dataset.price !== tier })
    cabinet.hidden = free
    cabinet.hash = free || membership.dataset.catalog === 'v2' ? tier :
      membership.dataset.catalog === 'legacy' ? 'current' : ''
    $('.plan-actions .js-download').hidden = $('.free-status').hidden = !free
    $('.pass-top b').hidden = free
    $('.pass-top b').textContent = free ? '' : tier.toUpperCase()
    if (pass.dataset.tier !== tier) membership.dataset.tier = pass.dataset.tier = tier
  }
  $$('[data-plan]').forEach(button => button.addEventListener('click', () => choose(button)))
  function showRates(rates, checking = false) {
    const modern = !!rates?.plus
    membership.dataset.catalog = checking ? 'loading' : modern ? 'v2' : rates ? 'legacy' : 'unavailable'
    $$('[data-plus-only]').forEach(el => { el.hidden = !modern })
    $$('[data-legacy-only]').forEach(el => { el.hidden = modern })
    $$('[data-period]').forEach(el => { el.hidden = !rates })
    for (const tier of ['plus','pro']) {
      const price = rates?.[tier]
      const amount = price ? price.toLocaleString(LANG) + ' ₽' : ''
      $('[data-monthly="' + tier + '"]').textContent = amount
      $('[data-price="' + tier + '"] strong').textContent = amount || tier.toUpperCase()
    }
    const tier = !modern && pass.dataset.tier === 'plus' ? 'pro' : pass.dataset.tier
    choose($('[data-plan="' + tier + '"]'))
    retry.hidden = checking || !!rates
    note.textContent = checking ? (LANG === 'en' ? 'Checking prices…' : 'Проверяем цены…') : rates ? hint :
      (LANG === 'en' ? 'Could not load prices' : 'Не удалось загрузить цены')
  }
  async function refreshRates() {
    if (membership.dataset.catalog === 'loading') return
    showRates(null, true)
    const rates = await publicRates(expected).catch(() => null)
    showRates(rates)
  }
  retry.addEventListener('click', refreshRates)
  window.addEventListener('pageshow', event => { if (event.persisted) refreshRates() })
  refreshRates()

  const visibility = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) target.classList.toggle('playing', isIntersecting)
  })
  for (const target of [$('.runway'), $('.pass-stage')]) visibility.observe(target)
  const sections = $$('.top a[href^="#"]').map(link => ({link, section:$(link.hash)}))
  let highlighted, frame
  function markSection() {
    frame = 0
    const threshold = innerHeight * .35
    const atBottom = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight
    const active = (atBottom ? sections.at(-1) : sections.findLast(item => item.section.getBoundingClientRect().top <= threshold))?.link
    if (highlighted === active) return
    highlighted?.removeAttribute('aria-current')
    active?.setAttribute('aria-current', 'location')
    highlighted = active
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(markSection) }
  window.addEventListener('scroll', schedule, {passive:true})
  new ResizeObserver(schedule).observe(document.body)
  markSection()
})()
