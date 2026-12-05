import { useEffect, useId, useState } from 'react'
import { Close, Search } from '../../shared/Icons'
import type { TrackFind } from './useTrackFind'

export function TrackFindBar({ find, scope }: { find: TrackFind; scope: string }): JSX.Element | null {
  const id = useId()
  const status = !find.query.trim() ? 'Введите название или исполнителя' : find.matches.length
    ? `${find.position + 1} из ${find.matches.length}` : 'Нет совпадений'
  const [announcement, setAnnouncement] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setAnnouncement(status), 250)
    return () => clearTimeout(timer)
  }, [status])
  if (!find.open) return null
  return (
    <div className="track-find" role="search" aria-label={scope}>
      <div className="track-find__field">
        <label htmlFor={id} className="track-find__label"><Search size={14} /> {scope}</label>
        <input
          id={id}
          ref={find.inputRef}
          value={find.query}
          onChange={(event) => find.setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            find.move(event.shiftKey ? -1 : 1)
          }}
          placeholder="Название или исполнитель"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <span className="track-find__count muted" aria-hidden="true">{status}</span>
      <span className="track-find__announcement" role="status">{announcement}</span>
      <button type="button" className="iconbtn" disabled={!find.matches.length}
        aria-label="Предыдущее совпадение" title="Предыдущее совпадение (Shift+Enter)" onClick={() => find.move(-1)}>↑</button>
      <button type="button" className="iconbtn" disabled={!find.matches.length}
        aria-label="Следующее совпадение" title="Следующее совпадение (Enter)" onClick={() => find.move(1)}>↓</button>
      <button type="button" className="iconbtn" aria-label="Закрыть поиск по списку" title="Закрыть (Esc)" onClick={find.close}>
        <Close size={14} />
      </button>
    </div>
  )
}
