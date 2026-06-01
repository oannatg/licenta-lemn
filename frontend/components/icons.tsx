/**
 * Iconițe inline (stil Lucide minimalist).
 *
 * Toate folosesc:
 *  - același viewBox (24×24)
 *  - același stroke width (1.5)
 *  - același default size (18)
 *  - stroke="currentColor" → preiau culoarea de la parent
 *
 * Așa rămân vizual coerente: aceeași grosime de linie pe ecran, aceeași
 * familie. NU folosim librărie (zero dependențe).
 */

type IconProps = {
  className?: string;
  size?: number;
};

const STROKE = 1.5;
const DEFAULT_SIZE = 18;

export function TreeIcon({ className, size = DEFAULT_SIZE }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3L6 12h3l-3 4.5h4.5V21h3v-4.5H18L15 12h3l-6-9Z" />
    </svg>
  );
}

export function MoonIcon({ className, size = DEFAULT_SIZE }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
    </svg>
  );
}

export function SunIcon({ className, size = DEFAULT_SIZE }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}
