import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LikedScreen } from '../src/renderer/shell/screens/LikedScreen'
import { PlaylistScreen } from '../src/renderer/shell/screens/PlaylistScreen'
import { TopBar } from '../src/renderer/shell/components/TopBar'
import { ROW_HEIGHT, type Density } from '../src/shared/types'
import type { Track } from '../src/shared/domain'
import type { ServiceFilter } from '../src/renderer/shell/useServiceFilter'
import '../src/renderer/shared/fonts.css'
import '../src/renderer/shared/tokens.css'
import '../src/renderer/shell/shell.css'
import '../src/renderer/shell/screens.css'
import '../src/renderer/shell/parts.css'
import '../src/renderer/shell/parts2.css'
import '../src/renderer/shell/parts4.css'
import '../src/renderer/shell/parts5.css'

const tracks: Track[] = Array.from({ length: 6000 }, (_, index) => ({
  id: `${index % 2 ? 'yandex' : 'vk'}:${index}`, service: index % 2 ? 'yandex' : 'vk', nativeId: String(index),
  title: [170, 5999].includes(index) ? 'Ночной Полёт' : `Композиция ${index}`,
  artists: index === 3210 ? ['Другой исполнитель', 'НОЧНОЙ ансамбль'] : ['Исполнитель'],
  artistRefs: [], album: null, albumId: null, durationMs: 180000, coverUrl: null, liked: true, available: index !== 5999
}))
const calls = { play: [] as number[], commands: [] as unknown[], globalSearch: [] as string[] }
// These screens do not need IPC for searching; record any unexpected playback.
window.shell = { command: (command) => calls.commands.push(command) } as unknown as typeof window.shell

function Fixture() {
  const [mode, setMode] = useState('liked')
  const [filter, setFilter] = useState<ServiceFilter>('vk')
  const [collection, setCollection] = useState(tracks)
  Object.assign(window, { testApi: {
    calls,
    setMode: (value: string) => { setMode(value); document.querySelector('.app__content')!.scrollTop = 0 },
    setFilter,
    setCount: (count: number) => setCollection(tracks.slice(0, count)),
    density: (density: Density) => {
      document.documentElement.dataset.density = density
      document.documentElement.style.setProperty('--row-h', `${ROW_HEIGHT[density]}px`)
    }
  } })
  const props = {
    tracks: collection, loading: false, activeId: 'vk:170', playing: true,
    onPlay: (index: number) => calls.play.push(index), onToggleLike: () => {},
    downloadedIds: new Set<string>(), onDownload: () => {}, onDownloadAll: () => {}, onSimilar: () => {}
  }
  return <div className="app"><div className="app__body"><div className="app__main">
    <TopBar query="" error={null} update={{phase:'idle',version:null,progress:0,error:null,checkedAt:null}}
      filter={filter} onFilter={setFilter} onSearch={(query) => calls.globalSearch.push(query)} onToggleMini={() => {}} />
    <main className="app__content">
      <div key={mode} className="app__screen">
        {mode === 'liked' ? <LikedScreen {...props} filter={filter} /> : mode === 'playlist'
          ? <PlaylistScreen {...props} title="Тестовый плейлист" subtitle="6000 треков" coverUrl={null} service={null} onBack={() => {}} />
          : <p>Другой экран</p>}
      </div>
    </main>
    <div className="dock">Панель воспроизведения</div>
  </div></div></div>
}
createRoot(document.getElementById('root')!).render(<Fixture />)
