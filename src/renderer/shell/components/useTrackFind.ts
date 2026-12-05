import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Track } from '@shared/domain'

/** Search the collection, never the rendered (virtualized) slice. */
export function useTrackFind(tracks: Track[]) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [revision, setRevision] = useState(0)
  const matches = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    if (!open || !needle) return []
    return tracks.reduce<number[]>((found, track, index) => {
      if (
        track.title.toLocaleLowerCase().includes(needle) ||
        track.artists.join(', ').toLocaleLowerCase().includes(needle)
      ) found.push(index)
      return found
    }, [])
  }, [tracks, query, open])
  const [selection, setSelection] = useState({ matches, position: 0 })
  // A new query or collection starts at its first match, without a stale frame.
  const position = selection.matches === matches ? selection.position : 0
  const currentIndex = matches[position] ?? null
  const matchIndices = useMemo(() => new Set(matches), [matches])

  const show = useCallback(() => {
    setOpen(true)
    setRevision((value) => value + 1)
    inputRef.current?.focus({ preventScroll: true })
    inputRef.current?.select()
  }, [])
  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true })
  }, [])
  const move = (direction: number): void => {
    if (!matches.length) return
    setSelection({ matches, position: (position + direction + matches.length) % matches.length })
    // Re-reveal even the sole match if the user has scrolled away from it.
    setRevision((value) => value + 1)
  }

  useEffect(() => {
    if (!open) return
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    inputRef.current?.focus({ preventScroll: true })
    inputRef.current?.select()
  }, [open])

  useEffect(() => {
    const keydown = (event: KeyboardEvent): void => {
      if (event.defaultPrevented || event.isComposing) return
      // Do not steal keys from an open modal (for example, adding to a playlist).
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return
      if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.code === 'KeyF' || event.key.toLowerCase() === 'f')) {
        event.preventDefault()
        show()
      } else if (open && event.key === 'Escape') {
        event.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [open, show, close])

  return { open, query, setQuery, inputRef, show, close, move, matches, position, currentIndex, matchIndices, revision }
}

export type TrackFind = ReturnType<typeof useTrackFind>
