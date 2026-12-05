const { app, BrowserWindow } = require('electron')
const { join } = require('node:path')
const { writeFileSync } = require('node:fs')
const assert = require('node:assert/strict')
const work = process.env.DUET_FIND_TEST_DIR
app.setPath('userData', join(work, 'profile'))
app.whenReady().then(async () => {
  const win = new BrowserWindow({ width: 1100, height: 760, show: false, webPreferences: { backgroundThrottling: false } })
  const js = (code) => win.webContents.executeJavaScript(code)
  const pause = () => new Promise((resolve) => setTimeout(resolve, 70))
  const key = async (keyCode, modifiers = []) => {
    win.webContents.sendInputEvent({ type: 'keyDown', keyCode, modifiers })
    win.webContents.sendInputEvent({ type: 'keyUp', keyCode, modifiers })
    await pause()
  }
  const query = async (value) => {
    await js(`(() => { const input = document.querySelector('.track-find input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)});
      input.dispatchEvent(new Event('input', { bubbles: true })); })()`)
    await pause()
  }
  const current = async (index) => {
    const data = await js(`(() => {
      const row = document.querySelector('.trackrow--find-current');
      const r = row?.getBoundingClientRect();
      const bar = document.querySelector('.track-find').getBoundingClientRect();
      const dock = document.querySelector('.dock').getBoundingClientRect();
      return { index: row ? Number(row.querySelector('.trackrow__num').textContent) - 1 : null,
        visible: !!r && r.top >= bar.bottom && r.bottom <= dock.top,
        count: document.querySelectorAll('.trackrow').length,
        status: document.querySelector('.track-find__count').textContent,
        rowTop: r?.top, rowHeight: r?.height, barBottom: bar.bottom, dockTop: dock.top,
        density: document.documentElement.dataset.density, scrollTop: document.querySelector('.app__content').scrollTop };
    })()`)
    assert.equal(data.index, index, JSON.stringify(data))
    assert.equal(data.visible, true, `Match must be visible: ${JSON.stringify(data)}`)
    assert.ok(data.count < 90, `Virtualization was lost: ${data.count}`)
    return data
  }
  try {
    await win.loadFile(join(work, 'index.html'))
    win.showInactive()
    await pause()
    assert.equal(await js("document.querySelectorAll('.trackrow--find-current').length"), 0)
    await js("document.querySelector('.topbar input').focus()")
    await key('f', ['control'])
    assert.equal(await js("document.activeElement === document.querySelector('.track-find input')"), true)
    await query('нОчНоЙ')
    assert.equal((await current(170)).status, '1 из 3')
    assert.equal(await js("document.querySelectorAll('.trackrow--active').length"), 1)
    await key('Enter')
    assert.equal((await current(3210)).status, '2 из 3')
    await key('Enter')
    assert.equal((await current(5999)).status, '3 из 3')
    await key('Enter')
    await current(170)
    await key('Enter', ['shift'])
    await current(5999)
    await js("document.querySelector('[aria-label=\"Предыдущее совпадение\"]').click()")
    await pause()
    await current(3210)
    await js("document.querySelector('[aria-label=\"Следующее совпадение\"]').click()")
    await pause()
    await current(5999)
    await query('  ночной полёт  ')
    assert.equal((await current(170)).status, '1 из 2')
    await query('другой ИСПОЛНИТЕЛЬ')
    assert.equal((await current(3210)).status, '1 из 1')
    // IME confirmation must not move to a different match.
    await query('ночной')
    await js("document.querySelector('.track-find input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }))")
    await pause()
    await current(170)
    // A single match can be re-revealed after scrolling away.
    await query('ансамбль')
    await js("document.querySelector('.app__content').scrollTop = 0")
    await pause()
    await key('Enter')
    await current(3210)
    for (const density of ['compact', 'roomy', 'normal']) {
      await js(`testApi.density('${density}')`)
      await pause()
      await current(3210)
    }
    for (const theme of ['light', 'dark']) {
      await js(`document.documentElement.dataset.theme = '${theme}'`)
      await pause()
      await current(3210)
      writeFileSync(join(work, `liked-${theme}.png`), (await win.webContents.capturePage()).toPNG())
    }
    // Search is separate from the global search and playback.
    await js("document.querySelector('.topbar form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))")
    assert.equal(await js('testApi.calls.globalSearch.length'), 1)
    assert.deepEqual(await js('testApi.calls.play'), [])
    assert.deepEqual(await js('testApi.calls.commands'), [])
    await query('совпадений нет')
    assert.equal(await js("document.querySelector('.track-find__count').textContent"), 'Нет совпадений')
    assert.equal(await js("document.querySelectorAll('.trackrow--find').length"), 0)
    await query('  ')
    assert.equal(await js("document.querySelectorAll('.trackrow--find').length"), 0)
    await key('Escape')
    assert.equal(await js("document.querySelector('.track-find')"), null)
    assert.equal(await js("document.activeElement === document.querySelector('.topbar input')"), true)
    // Closing restores the VK-only view (all rendered numbers map to VK rows).
    assert.ok(await js("document.querySelectorAll('.trackrow').length") > 0)
    assert.equal(await js("[...document.querySelectorAll('.trackrow .servicebadge')].every(x => x.alt === 'VK Музыка')"), true)
    // Repeat Ctrl+F selects the query and returns to a match after manual scrolling.
    await key('f', ['control'])
    await query('ночной')
    await current(170)
    await js("document.querySelector('.app__content').scrollTop = 0")
    await pause()
    await key('f', ['control'])
    await current(170)
    assert.equal(await js("document.querySelector('.track-find input').selectionEnd"), 6)
    await key('Escape')
    await js("testApi.setMode('playlist')")
    await pause()
    await key('f', ['control'])
    await query('ночной')
    await current(170)
    win.setSize(940, 600)
    await pause()
    await key('Enter')
    await current(3210)
    // Playback still receives the original playlist index, never a match index.
    await js("document.querySelector('.trackrow--find-current .trackrow__index').click()")
    assert.deepEqual(await js('testApi.calls.play'), [3210])
    await js('testApi.setCount(30)')
    await pause()
    assert.equal(await js("document.querySelector('.track-find__count').textContent"), 'Нет совпадений')
    await query('композиция 29')
    assert.equal((await current(29)).status, '1 из 1')
    await js('testApi.setCount(0)')
    await pause()
    await key('Enter')
    assert.equal(await js("document.querySelector('.track-find__count').textContent"), 'Нет совпадений')
    await js('testApi.setCount(6000)')
    await pause()
    await query('ночной')
    await current(170)
    // One row (no virtualization), and a literal query with regex characters.
    await js('testApi.setCount(1)')
    await pause()
    await query('композиция 0')
    await current(0)
    await query('.*')
    assert.equal(await js("document.querySelector('.track-find__count').textContent"), 'Нет совпадений')
    await js("testApi.setMode('other')")
    await pause()
    await key('f', ['control'])
    assert.equal(await js("document.querySelector('.track-find')"), null)
    console.log('PASS: 6000 tracks; both services; title/artists; wrap; keys/buttons; IME; density/themes; empty/updated collections; playlist indices; global search and playback isolation.')
    console.log(`Screenshots: ${work}`)
    app.exit(0)
  } catch (error) {
    writeFileSync(join(work, 'failure.png'), (await win.webContents.capturePage()).toPNG())
    console.error(error)
    console.error(`Failure screenshot: ${work}`)
    app.exit(1)
  }
})
