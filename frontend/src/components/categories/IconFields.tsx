import { useId } from 'react'

interface IconFieldsProps {
  icon: string
  onIconChange: (raw: string) => void
  excludeFromAnalytics: boolean
  onExcludeChange: (exclude: boolean) => void
}

/** Icon and "exclude from analytics" fields shared by the category and subcategory modals. */
export function IconFields({
  icon,
  onIconChange,
  excludeFromAnalytics,
  onExcludeChange,
}: Readonly<IconFieldsProps>) {
  const iconId = useId()

  return (
    <>
      <div className="category-modal__field">
        <label className="category-modal__label" htmlFor={iconId}>Icon</label>
        <input
          className="category-modal__emoji-solo-input"
          id={iconId}
          value={icon}
          onChange={(e) => onIconChange(e.target.value)}
          placeholder="?"
        />
      </div>

      <label className="category-modal__checkbox-row">
        <input
          type="checkbox"
          className="category-modal__checkbox"
          checked={excludeFromAnalytics}
          onChange={(e) => onExcludeChange(e.target.checked)}
        />
        <span className="category-modal__checkbox-text">Exclude from analytics</span>
      </label>
    </>
  )
}
