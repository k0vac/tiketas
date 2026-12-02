import { useTranslation } from 'react-i18next'
import type { CinemaHall } from '#/lib/cinema.ts'

export default function HallMap({
  halls,
  selectedId,
  onSelect,
}: {
  halls: Array<CinemaHall>
  selectedId: number
  onSelect: (id: number) => void
}) {
  const { t } = useTranslation()

  return (
    <div className="hall-map">
      <p className="hall-foyer">{t('halls.foyer')}</p>
      <div className="hall-plan">
        <div className="hall-corridor" aria-hidden="true">
          <span>{t('halls.corridor')}</span>
        </div>
        {halls.map((hall) => {
          const selected = hall.id === selectedId
          return (
            <button
              key={hall.id}
              type="button"
              className="hall-cube"
              data-side={hall.map.side}
              data-row={hall.map.row}
              data-kind={hall.kind}
              aria-pressed={selected}
              aria-label={t('halls.selectHall', {
                hall: hall.subtitle,
                title: hall.title,
              })}
              onClick={() => onSelect(hall.id)}
            >
              <span className="hall-cube-door" aria-hidden="true" />
              <span className="island-kicker m-0">{hall.subtitle}</span>
              <span className="hall-cube-title">{hall.title}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
