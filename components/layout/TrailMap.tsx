import { RouteMarker } from './RouteMarker';
const legs = [
  'M23 162 C55 145 64 154 84 131',
  'M84 131 C104 108 70 113 85 97',
  'M85 97 C100 81 129 99 145 78',
  'M145 78 C161 57 122 56 164 32',
];
// The map grows into the free space between Path Finder and the utilities.
const route =
  'M23 162 C55 145 64 154 84 131 S70 113 85 97 S129 99 145 78 S122 56 164 32';
export function TrailMap({ step }: { step?: number }) {
  return (
    <svg
      className="trail-map"
      viewBox="0 0 214 190"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      preserveAspectRatio="xMidYMid meet"
    >
      <g className="map-contours" strokeWidth=".8">
        {Array.from({ length: 16 }, (_, n) => (
          <path
            key={n}
            transform={`translate(25 27) scale(${0.22 + n * 0.11})`}
            vectorEffect="non-scaling-stroke"
            d="M-110 3C-86-41-50-32-39-60S14-86 31-60 115-54 108-16 68 4 55 33 40 62 12 62-45 41-63 60-117 71-110 3Z"
          />
        ))}
        {Array.from({ length: 12 }, (_, n) => (
          <path
            key={n}
            transform={`translate(206 175) scale(${0.22 + n * 0.098})`}
            vectorEffect="non-scaling-stroke"
            d="M-78 8C-37-10-53-44-29-68S43-75 66-50 102-2 86 39 9 87-41 75-130 33-78 8Z"
          />
        ))}
      </g>
      <path
        d={route}
        strokeWidth="1.4"
        strokeDasharray="2 5"
        strokeLinecap="round"
        opacity=".58"
      />
      {step === undefined ? (
        <>
          {' '}
          <path
            className="map-climb"
            d={route}
            strokeWidth="1.6"
            strokeLinecap="round"
            pathLength="1"
          />
          <g fill="var(--header)" strokeWidth="1.5">
            <circle cx="23" cy="162" r="3.4" />
            <circle cx="85" cy="97" r="3.4" />
          </g>
          <circle cx="164" cy="32" r="10" className="map-peak" />
          <circle cx="164" cy="32" r="4" fill="currentColor" stroke="none" />
        </>
      ) : (
        <>
          <g fill="var(--paper)" strokeWidth="1.4">
            {[
              [23, 162],
              [84, 131],
              [85, 97],
              [145, 78],
              [164, 32],
            ].map(([x, y], i) => (
              <circle cx={x} cy={y} r={i === 4 ? 5 : 3.5} key={i} />
            ))}
          </g>
          <RouteMarker step={step} segments={legs} small />
        </>
      )}
    </svg>
  );
}
