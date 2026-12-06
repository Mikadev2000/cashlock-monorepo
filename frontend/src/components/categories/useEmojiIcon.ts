import { useState } from 'react'
import { suggestEmoji } from '@/lib/emojiSuggestions'

/** Icon state that auto-suggests an emoji from the name until the user picks one. */
export function useEmojiIcon(initialIcon: string, setName: (name: string) => void) {
  const [icon, setIcon] = useState(initialIcon)
  const [iconAutoSuggested, setIconAutoSuggested] = useState(false)

  function handleNameChange(value: string) {
    setName(value)
    if (!icon.trim() || iconAutoSuggested) {
      const suggested = suggestEmoji(value)
      if (suggested) {
        setIcon(suggested)
        setIconAutoSuggested(true)
      }
    }
  }

  function handleIconChange(raw: string) {
    const segments = [...new Intl.Segmenter().segment(raw)]
    const first = segments[0]?.segment ?? ''
    if (!first || /(\p{Extended_Pictographic}|\p{Regional_Indicator})/u.test(first)) {
      setIcon(first)
      setIconAutoSuggested(false)
    }
  }

  function resetIcon() {
    setIcon('')
    setIconAutoSuggested(false)
  }

  return { icon, handleNameChange, handleIconChange, resetIcon }
}
