import { useId } from 'react'

const SPARKS: [number, number, number, string, string][] = [
  [260, 185, 2.5, '#7CE8FF', '0s'],
  [540, 125, 2.2, '#FFD600', '1.4s'],
  [980, 145, 2.5, '#7CE8FF', '2.2s'],
  [1210, 250, 2.2, '#FFD600', '0.8s'],
  [370, 770, 2.2, '#00D4FF', '1.8s'],
]

export default function PlnEnergyBackdrop({
  variant = 'page',
  fixed = false,
}: {
  variant?: 'page' | 'navbar' | 'banner'
  fixed?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const id = (name: string) => `${uid}-${name}`

  if (variant === 'navbar') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="pln-orb-slow absolute -left-16 -top-14 size-48 rounded-full bg-pln-light/24 blur-3xl" />
        <div className="pln-orb-reverse absolute right-1/4 -top-12 size-44 rounded-full bg-pln-yellow/16 blur-3xl" />

        <svg
          viewBox="0 0 1440 80"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <filter id={id('glow')} x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur stdDeviation="1.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={id('line')} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00D4FF" stopOpacity="0" />
              <stop offset="0.35" stopColor="#00D4FF" stopOpacity="0.4" />
              <stop offset="0.7" stopColor="#FFD600" stopOpacity="0.32" />
              <stop offset="1" stopColor="#FFD600" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d="M-40 46 C 280 20, 560 66, 860 36 C 1100 14, 1280 54, 1480 34"
            stroke={`url(#${id('line')})`}
            strokeWidth="1.2"
          />
          <path
            d="M-40 46 C 280 20, 560 66, 860 36 C 1100 14, 1280 54, 1480 34"
            stroke="#7CE8FF"
            strokeOpacity="0.62"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="34 176"
            filter={`url(#${id('glow')})`}
            className="pln-energy-flow"
          />
        </svg>
      </div>
    )
  }

  if (variant === 'banner') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Single Soft Ambient Cyan Glow */}
        <div className="pln-orb-slow absolute -right-24 -top-24 size-80 rounded-full bg-pln-light/18 blur-3xl" />

        {/* Minimal Single Wave Contour along Bottom Edge */}
        <svg
          viewBox="0 0 1200 260"
          fill="none"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id={id('wave')} x1="0" y1="180" x2="1200" y2="260" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00A8C6" stopOpacity="0.06" />
              <stop offset="1" stopColor="#00D4FF" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id={id('line')} x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00D4FF" stopOpacity="0" />
              <stop offset="0.45" stopColor="#00D4FF" stopOpacity="0.32" />
              <stop offset="0.85" stopColor="#FFD600" stopOpacity="0.24" />
              <stop offset="1" stopColor="#FFD600" stopOpacity="0" />
            </linearGradient>
          </defs>

          <path
            d="M0 225 C 340 195, 760 250, 1200 180 L 1200 260 L 0 260 Z"
            fill={`url(#${id('wave')})`}
          />
          <path
            d="M0 225 C 340 195, 760 250, 1200 180"
            stroke={`url(#${id('line')})`}
            strokeWidth="1.2"
          />
          <path
            d="M0 225 C 340 195, 760 250, 1200 180"
            stroke="#7CE8FF"
            strokeOpacity="0.45"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="32 220"
            className="pln-energy-flow-slow"
          />
        </svg>
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 overflow-hidden`}
    >
      {/* Calm Ambient Aurora Orbs */}
      <div className="pln-orb-slow absolute -left-24 -top-24 size-[34rem] rounded-full bg-pln-light/26 blur-[110px]" />
      <div className="pln-orb-reverse absolute -right-20 top-8 size-[28rem] rounded-full bg-pln-yellow/18 blur-[100px]" />
      <div className="pln-orb-slow absolute -bottom-32 left-1/3 size-[30rem] rounded-full bg-[#008bb8]/28 blur-[120px]" />

      {/* Clean Curved PLN Energy Waves + Subtle Transmission Horizon */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <filter id={id('glow')} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={id('ribbon1')} x1="0" y1="620" x2="1440" y2="860" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00A8C6" stopOpacity="0.2" />
            <stop offset="0.55" stopColor="#007EA7" stopOpacity="0.11" />
            <stop offset="1" stopColor="#FFD600" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id={id('ribbon2')} x1="1440" y1="540" x2="0" y2="900" gradientUnits="userSpaceOnUse">
            <stop stopColor="#071B2B" stopOpacity="0.52" />
            <stop offset="0.5" stopColor="#005B7A" stopOpacity="0.24" />
            <stop offset="1" stopColor="#041320" stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id={id('cyan')} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00D4FF" stopOpacity="0" />
            <stop offset="0.25" stopColor="#00D4FF" stopOpacity="0.48" />
            <stop offset="0.7" stopColor="#38BDF8" stopOpacity="0.32" />
            <stop offset="1" stopColor="#00D4FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id('yellow')} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFD600" stopOpacity="0" />
            <stop offset="0.35" stopColor="#FFD600" stopOpacity="0.46" />
            <stop offset="0.75" stopColor="#FFE866" stopOpacity="0.26" />
            <stop offset="1" stopColor="#FFD600" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id('red')} x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E5252A" stopOpacity="0" />
            <stop offset="0.4" stopColor="#FF5A5F" stopOpacity="0.32" />
            <stop offset="0.8" stopColor="#FFD600" stopOpacity="0.18" />
            <stop offset="1" stopColor="#E5252A" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Minimal Static Concentric Rings */}
        <circle cx="1290" cy="140" r="240" stroke="white" strokeOpacity="0.05" strokeWidth="1" />
        <circle cx="130" cy="760" r="260" stroke="#00D4FF" strokeOpacity="0.06" strokeWidth="1" />

        {/* Flowing Translucent Horizon Wave Ribbons */}
        <path
          d="M-60 660 C 220 560, 490 770, 820 650 C 1090 550, 1270 620, 1500 540 L 1500 940 L -60 940 Z"
          fill={`url(#${id('ribbon1')})`}
        />
        <path
          d="M-60 760 C 260 680, 560 850, 910 735 C 1170 650, 1320 740, 1500 685 L 1500 940 L -60 940 Z"
          fill={`url(#${id('ribbon2')})`}
        />

        {/* 3 Clean PLN Tri-Color Flowing Curves (Unified Calm Direction) */}
        <path
          d="M-80 230 C 180 120, 430 330, 740 215 C 1020 110, 1240 270, 1520 170"
          stroke={`url(#${id('cyan')})`}
          strokeWidth="1.6"
        />
        <path
          d="M-80 230 C 180 120, 430 330, 740 215 C 1020 110, 1240 270, 1520 170"
          stroke="#7CE8FF"
          strokeOpacity="0.65"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="38 172"
          filter={`url(#${id('glow')})`}
          className="pln-energy-flow"
        />

        <path
          d="M-80 685 C 240 570, 510 785, 830 660 C 1100 555, 1280 655, 1520 565"
          stroke={`url(#${id('yellow')})`}
          strokeWidth="1.7"
        />
        <path
          d="M-80 685 C 240 570, 510 785, 830 660 C 1100 555, 1280 655, 1520 565"
          stroke="#FFD600"
          strokeOpacity="0.7"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="44 166"
          filter={`url(#${id('glow')})`}
          className="pln-energy-flow-slow"
        />

        <path
          d="M-80 730 C 270 620, 540 825, 870 705 C 1140 605, 1300 705, 1520 625"
          stroke={`url(#${id('red')})`}
          strokeWidth="1.4"
        />

        {/* Subtle Architectural SUTET Transmission Tower Silhouettes */}
        <g stroke="white" strokeOpacity="0.11" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M98 900 L124 620 L150 900" />
          <path d="M124 620 L124 585" />
          <path d="M84 658 L164 658 M92 708 L156 708 M104 770 L144 770 M112 835 L136 835" />
          <path d="M114 708 L138 770 M134 708 L110 770 M108 770 L138 835 M140 770 L108 835" />
          <path d="M1292 900 L1318 640 L1344 900" />
          <path d="M1318 640 L1318 608" />
          <path d="M1278 676 L1358 676 M1286 724 L1350 724 M1298 784 L1338 784 M1306 844 L1330 844" />
          <path d="M1308 724 L1332 784 M1328 724 L1304 784 M1302 784 L1332 844 M1334 784 L1302 844" />
          <path d="M164 658 Q 720 820 1278 676" strokeOpacity="0.09" />
          <path d="M156 708 Q 720 865 1286 724" strokeOpacity="0.06" />
        </g>

        {/* Soft Breathing Light Accents */}
        {SPARKS.map(([cx, cy, r, fill, delay], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={r}
            fill={fill}
            className="pln-spark"
            style={{ animationDelay: delay }}
          />
        ))}
      </svg>

      {/* Soft Radial Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(3,14,24,0.44)_100%)]" />
    </div>
  )
}
