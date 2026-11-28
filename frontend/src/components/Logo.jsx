// Simple SVG version of the TaikApp logo.
// To use your real logo: replace the <svg> in LogoIcon with
//   <img src="/logo.png" alt="TaikApp" width={size} height={size} />

export const LogoIcon = ({ size = 48 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="TaikApp logo">
    <defs>
      <linearGradient id="taik-g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#4ade80" />
        <stop offset="100%" stopColor="#0a7a47" />
      </linearGradient>
    </defs>
    <path
      d="M8 16 Q8 10 15 10 H44 Q51 10 48 17 L44 24 H36 V50 Q36 55 31 55 Q26 55 26 50 V24 H15 Q8 24 8 16 Z"
      fill="url(#taik-g)"
    />
    <circle cx="43" cy="37" r="2.6" fill="#0b1f16" />
    <circle cx="50" cy="37" r="2.6" fill="#0b1f16" />
    <circle cx="57" cy="37" r="2.6" fill="#0b1f16" />
    <path d="M50 6 L62 3 L56 16 L53 11 Z" fill="#0a7a47" />
  </svg>
);

const Logo = ({ size = 40, showText = true, textSize = 24 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <LogoIcon size={size} />
    {showText && (
      <span style={{ fontSize: textSize, fontWeight: 800, letterSpacing: "-0.5px" }}>
        <span style={{ color: "var(--color-dark)" }}>Taik</span>
        <span style={{ color: "var(--color-green)" }}>App</span>
      </span>
    )}
  </div>
);

export default Logo;