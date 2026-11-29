import { useTranslation } from 'react-i18next'
import { SEAT_COLS, SEAT_ROWS, seatId } from '#/lib/checkout.ts'

function SeatIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true">
      <rect x="7" y="3.5" width="18" height="13" rx="3.5" fill="currentColor" />
      <rect x="4.5" y="16.5" width="23" height="7" rx="2.2" fill="currentColor" />
      <rect x="5" y="24.5" width="6" height="4.5" rx="1.2" fill="currentColor" />
      <rect x="21" y="24.5" width="6" height="4.5" rx="1.2" fill="currentColor" />
    </svg>
  )
}

export default function SeatMap({
  occupied,
  selected,
  onToggle,
}: {
  occupied: Set<string>
  selected: Array<string>
  onToggle: (id: string) => void
}) {
  const { t } = useTranslation()
  const selectedSet = new Set(selected)

  return (
    <div className="seat-map-wrap">
      <p className="seat-screen">{t('checkout.screen')}</p>
      <table className="seat-table">
        <thead>
          <tr>
            <th className="seat-row-label" />
            {Array.from({ length: SEAT_COLS }, (_, index) => (
              <th key={index + 1}>{index + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SEAT_ROWS.map((row) => (
            <tr key={row}>
              <th className="seat-row-label">{row}</th>
              {Array.from({ length: SEAT_COLS }, (_, index) => {
                const id = seatId(row, index + 1)
                const taken = occupied.has(id)
                const isSelected = selectedSet.has(id)
                const state = taken ? 'taken' : isSelected ? 'selected' : 'open'
                return (
                  <td key={id}>
                    <button
                      type="button"
                      className="seat-btn"
                      data-state={state}
                      disabled={taken}
                      aria-pressed={isSelected}
                      aria-label={
                        taken
                          ? t('checkout.seatTaken', { id })
                          : t('checkout.seat', { id })
                      }
                      onClick={() => onToggle(id)}
                    >
                      <SeatIcon />
                      <span className="seat-label">{id}</span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="seat-legend">
        <li data-state="open">{t('checkout.available')}</li>
        <li data-state="selected">{t('checkout.yourSeat')}</li>
        <li data-state="taken">{t('checkout.taken')}</li>
      </ul>
    </div>
  )
}
