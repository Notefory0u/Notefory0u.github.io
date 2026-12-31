// The site pins the same RSA public key as the desktop updater. No download
// URL is exposed until the signed fields and the expected release path agree.
globalThis.ZenithRelease = (() => {
  const key = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAzQ1FnTVxpbu/M84feWwymksHwdbsHtMGkbby1Ekq3fgYbOX5AygtW/npg5yTPFmHtpl8/JgeJgC4IirRe9gaT3EAEUVnxs5Sw0abRiiCog6hEEGdvbN01C+ARd5bk+hBRC1L3N6FZ6GW/XG4cqETfFf60g9vewrIIKAQWjqGk7ELxuwL2XPBALpK91cNNONMy+bH3y8DhUQz/x7SxpSgZ3fXarD3QtZKgKmtDrEaRECVTcwIzqcTFHH6fz7KtPfdr2loHopKwwifKEOAMczWJwpCiBoDFJmo8aukkG1AJdhJpOhfR4uv5ySfRFlPf6SM5O+yk0IccR/1lTaOJ26SZNeDiz9OJ0lNgjjQsrlou4D0frksNhnElLM9576tZo7y8yRs3o5HR4PHjJVkPIhvtCg72WYb/VPfQaj1HylN4zmslOOnrfCjocUCsIjkflVtrT7P6rXKf0fiybBJNADziDx53FndDfeWy5zs6MXEOXFa8ylA/JTQc5IGwCoBMg7VAgMBAAE='
  const root = 'https://qsxqkpemtpuyduudrkmc.supabase.co/storage/v1/object/public/releases/'
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
  const sha = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)
  const saneSize = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max

  async function verify(m) {
    if (!m || typeof m.version !== 'string' || !/^\d{1,4}\.\d{1,4}\.\d{1,5}$/.test(m.version) ||
        m.url !== root + 'ForgeSetup-' + m.version + '.exe' || typeof m.sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(m.sha256) || !saneSize(m.size, 200 * 1048576) || m.size < 1000 ||
        (m.notes != null && (typeof m.notes !== 'string' || m.notes.length > 8000))) throw Error('manifest')
    const rsa = await crypto.subtle.importKey('spki', bytes(key), { name: 'RSA-PSS', hash: 'SHA-256' }, false, ['verify'])
    const valid = async (sig, fields) => typeof sig === 'string' && await crypto.subtle.verify(
      { name: 'RSA-PSS', saltLength: 32 }, rsa, bytes(sig), new TextEncoder().encode(fields.join('\n')))
    if (!await valid(m.signature, [m.version, m.url, m.sha256, m.size, m.notes ?? ''])) throw Error('installer')
    // Exact audited legacy build. Never use unsigned size metadata from the server.
    if (m.version === '0.0.66' && m.size === 2185068 && m.sha256 === '8F840F920B70B579AB75B9F986DAA44D450A6616FB00D24E100FBC9F961E7EB4')
      return 50755008
    if (!saneSize(m.payloadSize, 999 * 45000000) || !sha(m.payloadSha256) || !sha(m.moduleManifestSha256) ||
        typeof m.revision !== 'string' || !/^[a-f0-9]{40}$/.test(m.revision) ||
        !await valid(m.packageSignature, ['zenith-package-v2', m.signature, m.payloadSize,
          m.payloadSha256, m.revision, m.moduleManifestSha256])) throw Error('package')
    return m.payloadSize
  }

  async function readManifest() {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch(root + 'latest.json', { cache: 'no-store', redirect: 'error', signal: controller.signal })
      if (!response.ok || !response.body) throw Error('download')
      const reader = response.body.getReader()
      const data = new Uint8Array(32768)
      let n = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (n + value.length > data.length) { await reader.cancel(); throw Error('size') }
        data.set(value, n)
        n += value.length
      }
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, n)))
    } finally { clearTimeout(timer) }
  }

  // Only link directly to the asset whose size and digest were checked on GitHub.
  // A new release on the primary server must never silently point to an older installer.
  function githubLink(link, en, manifest) {
    if (!link) return
    const releases = 'https://github.com/Notefory0u/Zenith/releases'
    const matches = manifest?.version === '0.0.70' && manifest.size === 2307584 &&
      manifest.sha256.toUpperCase() === '678BB0F032C9598A71A38ACAFAEF41B456199C1A234CDABC3125F1CAA05870F3'
    link.href = matches ? releases + '/download/v0.0.70/ZenithSetup-0.0.70.exe' : releases
    link.querySelector('span').textContent = matches
      ? (en ? 'Download from GitHub' : 'Скачать с GitHub')
      : (en ? 'GitHub releases' : 'Выпуски на GitHub')
  }

  return async function bind(links, status, referral, lang, github) {
    const en = lang === 'en'
    githubLink(github, en)
    for (const a of links) { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true') }
    status.textContent = en ? 'Verifying release…' : 'Проверяем выпуск…'
    try {
      const m = await readManifest()
      const payload = await verify(m)
      githubLink(github, en, m)
      const ref = typeof referral === 'string' && /^[A-Z0-9_-]{3,24}$/.test(referral) ? referral : null
      // Older updaters require the signed ForgeSetup path. Only change the name saved by the browser.
      const filename = 'ZenithSetup-' + m.version + (ref ? '-ref-' + ref : '') + '.exe'
      const url = m.url + '?download=' + encodeURIComponent(filename)
      const mib = n => (n / 1048576).toLocaleString(en ? 'en-US' : 'ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      status.textContent = en
        ? `Version ${m.version} · installer ${mib(m.size)} MiB · total ${mib(m.size + payload)} MiB · Windows 10 / 11 x64`
        : `Версия ${m.version} · загрузчик ${mib(m.size)} МиБ · всего ${mib(m.size + payload)} МиБ · Windows 10 / 11 x64`
      for (const a of links) { a.href = url; a.removeAttribute('aria-disabled'); a.title = status.textContent }
    } catch {
      status.textContent = en ? 'Could not verify the release. Retry later or contact support.' : 'Не удалось проверить выпуск. Повторите позже или напишите в поддержку.'
    }
  }
})()
