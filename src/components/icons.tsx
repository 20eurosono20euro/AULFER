import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 24, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: "false" as const,
    ...rest,
  };
}

export function MapIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6 9 3Z" />
      <path d="M9 3v15M15 6v15" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8v.4" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 4 4" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m14.5 5-7 7 7 7" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m9.5 5 7 7-7 7" />
    </svg>
  );
}

export function LocateIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LayersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m12 3 8.5 4.5L12 12 3.5 7.5 12 3Z" />
      <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
    </svg>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6.2 3.5h3l1.3 3.6-2 1.4a11 11 0 0 0 5 5l1.4-2 3.6 1.3v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.2 5.7a2 2 0 0 1 2-2.2Z" />
    </svg>
  );
}

export function MailIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.3 3.6 8.5S14.4 18.2 12 20.5c-2.4-2.3-3.6-5.3-3.6-8.5S9.6 5.8 12 3.5Z" />
    </svg>
  );
}

export function NavigationIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 4 4 10.5l6.5 2.5L13 20 20 4Z" />
    </svg>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8L12 3.6Z" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c0-3 2.5-5.4 5.5-5.4s5.5 2.4 5.5 5.4" />
      <path d="M16 5.6a3 3 0 0 1 0 5.8M17.5 14.6c1.8.7 3 2.5 3 4.9" />
    </svg>
  );
}

export function SnowIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" />
      <path d="m9.6 4.6 2.4 2 2.4-2M9.6 19.4l2.4-2 2.4 2" />
    </svg>
  );
}

export function WifiIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 9.2a13 13 0 0 1 17 0M6.6 12.6a8.4 8.4 0 0 1 10.8 0M9.6 16a4 4 0 0 1 4.8 0" />
      <circle cx="12" cy="19.3" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function AccessibilityIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="4.6" r="1.8" />
      <path d="M7 8.4h10M12 8.4v5.2M12 13.6l-3 7M12 13.6l3 7" />
    </svg>
  );
}

export function PowerIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M13 3 6 13.5h5L10 21l7-10.5h-5L13 3Z" />
    </svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 4.5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4v-13ZM20 4.5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6v-13Z" />
    </svg>
  );
}

export function BuildingIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20.5V5.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M14 20.5V10h5a1 1 0 0 1 1 1v9.5M2.5 20.5h19" />
      <path d="M7 8h4M7 11.5h4M7 15h4" />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4 2.8 20h18.4L12 4Z" />
      <path d="M12 9.5v5M12 17.4v.2" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 8.5h3.5L8 6h8l1.5 2.5H21v11H3v-11Z" />
      <circle cx="12" cy="13.5" r="3.4" />
    </svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 15.5V3.5M8 7.3 12 3.5l4 3.8" />
      <path d="M4.5 13v7.5h15V13" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </svg>
  );
}

export function FilterIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 6.5h17M6.5 12h11M9.5 17.5h5" />
    </svg>
  );
}

/**
 * Marchio di Ferrara Study Map: un libro aperto le cui pagine si chiudono
 * in una punta di segnaposto. Il foro e la costola sono ricavati con una
 * maschera, così il marchio funziona sia su tessera terracotta sia in
 * monocromia (variant="mono", colore currentColor).
 */
export function FitIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

export function LegendIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="5.5" cy="7" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="5.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="5.5" cy="17" r="1.3" fill="currentColor" stroke="none" />
      <path d="M9.5 7h10M9.5 12h10M9.5 17h10" />
    </svg>
  );
}

export function BrandMark({ size = 32, variant = "tile" }: { size?: number; variant?: "tile" | "mono" }) {
  const glyph = (
    <g mask="url(#fsm-brand-cut)" fill={variant === "mono" ? "currentColor" : "#fbf4e6"} style={variant === "mono" ? undefined : { fill: "var(--brand-cream)" }}>
      <path d="M32 21.6C28 18 21.2 15.8 15.8 16.4L21.6 33.4 32 50.6 42.4 33.4 48.2 16.4C42.8 15.8 36 18 32 21.6Z" />
      {variant === "mono" ? null : (
        <path
          fill="none"
          stroke="#8a3420"
          strokeOpacity="0.5"
          strokeWidth="1.4"
          strokeLinecap="round"
          d="M23.6 22.6C25.4 22 27.2 22.2 28.8 23M40.4 22.6C38.6 22 36.8 22.2 35.2 23"
        />
      )}
    </g>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className="brand-mark-svg">
      <defs>
        <linearGradient id="fsm-brand-grad" x1="0" y1="0" x2="1" y2="1">
          {/* I colori vengono dai token --brand-*: nel tema scuro la tessera si schiarisce. */}
          <stop offset="0" stopColor="#b54c31" style={{ stopColor: "var(--brand-1)" }} />
          <stop offset="0.55" stopColor="#9a3b26" style={{ stopColor: "var(--brand-2)" }} />
          <stop offset="1" stopColor="#7a2c1b" style={{ stopColor: "var(--brand-3)" }} />
        </linearGradient>
        <mask id="fsm-brand-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <circle cx="32" cy="28.4" r="2.7" fill="#000" />
          <path d="M32 33.4V46.8" stroke="#000" strokeWidth="2.6" strokeLinecap="round" />
        </mask>
      </defs>
      {variant === "tile" ? (
        <>
          <rect width="64" height="64" rx="15" fill="url(#fsm-brand-grad)" />
          <rect x="1.1" y="1.1" width="61.8" height="61.8" rx="14" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.2" />
        </>
      ) : null}
      {glyph}
    </svg>
  );
}
