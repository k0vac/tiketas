import { withBase } from '#/lib/paths.ts'

const colorSrc = withBase('/assets/img/brand/logotiketas.png') ?? ''
const whiteSrc = withBase('/assets/img/brand/logotiketaswhite.png') ?? ''

export default function BrandLogo({ className }: { className?: string }) {
  return (
    <>
      <img src={colorSrc} alt="Tiketas" className={`brand-logo-color ${className ?? ''}`} />
      <img
        src={whiteSrc}
        alt=""
        className={`brand-logo-white ${className ?? ''}`}
        aria-hidden="true"
      />
    </>
  )
}
