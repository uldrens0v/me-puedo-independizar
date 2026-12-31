// The enclosing rectangle has the same aspect ratio at every size. Interiors
// illustrate a possible use of space and never describe a specific listing.
const ink = "#18364a";
const oak = "#cd8f50";
const teal = "#6db1a4";
const paper = "#fffbf0";

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#215449" strokeWidth=".55">
      <circle r="3" fill={oak} />
      {[0, 72, 144, 216, 288].map((n) => (
        <path
          key={n}
          transform={`rotate(${n})`}
          d="M0 0Q-4 -1 -1 -6Q3 -4 0 0"
          fill={n % 144 ? "#428475" : "#86af72"}
        />
      ))}
    </g>
  );
}

function Bed({
  x,
  y,
  scale = 1,
  single = false,
}: {
  x: number;
  y: number;
  scale?: number;
  single?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill="#f3d9b2" stroke="none" d="M-4 9H31V37H-4Z" />
      <g transform={single ? "scale(.65 1)" : undefined}>
        <rect width="27" height="33" rx="1" fill={paper} />
        <path d="M0 11H27V33H0Z" fill="#91bfc9" />
        <path
          d="M0 13H27M0 28H27M0 30H27"
          stroke="#fcf5dd"
          strokeWidth="1.25"
        />
        <path d="M0 10L27 10V14H0Z" fill="#badfdc" />
        <rect x="2" y="2" width="10" height="6" rx="1.4" fill="white" />
        <rect x="15" y="2" width="10" height="6" rx="1.4" fill="white" />
      </g>
      <rect
        x={single ? 20 : 29}
        y="1"
        width="6"
        height="7"
        rx=".8"
        fill={oak}
      />
      <circle cx={single ? 23 : 32} cy="4" r="1.8" fill={paper} />
    </g>
  );
}
function Bath({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect width="32" height="32" fill="#d0e8e5" stroke="none" />
      <path
        stroke="#a1cac6"
        strokeWidth=".4"
        d="M8 0V32M16 0V32M24 0V32M0 8H32M0 16H32M0 24H32"
      />
      <rect x="2" y="2" width="14" height="14" rx="1" fill="#fffdf5" />
      <path d="M3 3L15 15M3 15L15 3" stroke="#98b9c3" strokeWidth=".5" />
      <circle cx="9" cy="9" r="1.4" fill={ink} />
      <path d="M21 2H30V6H21ZM22 6V10A3.5 3.5 0 0 0 29 10V6Z" fill="white" />
      <rect x="22" y="19" width="9" height="11" fill={paper} />
      <ellipse cx="26" cy="24.5" rx="2.8" ry="3.6" fill="white" />
    </g>
  );
}
function Living({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect
        width="43"
        height="26"
        x="6"
        y="2"
        rx="1"
        fill="#f0bc84"
        stroke="none"
      />
      <path d="M8 3H47V27H8ZM10 3V27M45 3V27" stroke="#fff1d2" fill="none" />
      <rect width="35" height="14" x="10" y="18" rx="3" fill={teal} />
      <path d="M14 18V28H41V18M23 18V28M32 18V28M10 28H45" fill="none" />
      <rect
        width="6"
        height="6"
        x="14"
        y="21"
        rx="1.7"
        fill="#f8dca6"
        transform="rotate(-16 17 24)"
      />
      <rect
        width="6"
        height="6"
        x="35"
        y="21"
        rx="1.7"
        fill="#e1f3eb"
        transform="rotate(18 38 24)"
      />
      <rect x="19" y="6" width="16" height="8" rx="4" fill={paper} />
      <circle cx="30" cy="10" r="2" fill="#96baa0" />
      <rect x="22" y="8" width="4" height="3" fill={oak} />
      <Plant x={2} y={26} />
    </g>
  );
}
function Table({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 90, 180, 270].map((n) => (
        <rect
          key={n}
          transform={`rotate(${n})`}
          x="-4"
          y="-13"
          width="8"
          height="7"
          rx="2"
          fill={paper}
        />
      ))}
      <circle r="9" fill="#e7ad66" />
      <circle r="3" fill={paper} />
      <circle r="1.7" fill="#e97645" stroke="none" />
    </g>
  );
}
function Kitchen({
  x,
  y,
  scale = 1,
}: {
  x: number;
  y: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect width="11" height="46" fill="#fffbed" />
      <path d="M0 11H11M0 24H11M0 35H11M0 46L11 35" />
      <rect x="1.5" y="13" width="8" height="9" rx="1" fill="#c3d6da" />
      <path d="M9 17H6" strokeWidth="1.5" />
      {[3, 8].map((x) => (
        <g key={x}>
          <circle cx={x} cy="3" r="1.6" />
          <circle cx={x} cy="8" r="1.6" />
        </g>
      ))}
    </g>
  );
}

export function FloorPlan({ area }: { area: number }) {
  const studio = area < 41,
    large = area >= 64;
  const outline = area < 18 || area > 150;
  return (
    <svg
      viewBox="-6 -6 140 112"
      className="floorArt"
      aria-hidden="true"
      fill="none"
      stroke={ink}
      strokeWidth=".9"
      strokeLinejoin="round"
    >
      <rect
        x="3"
        y="4"
        width="128"
        height="100"
        fill="#153552"
        stroke="none"
        opacity=".14"
      />
      <rect width="128" height="100" fill="#fff4dd" />
      <g stroke="#ecdbb7" strokeWidth=".48">
        {Array.from({ length: 15 }, (_, i) => (
          <path key={i} d={`M${8 + i * 8} 0v100`} />
        ))}
      </g>
      {outline ? (
        <path
          d="M0 0L128 100M128 0L0 100"
          stroke="#c1a17f"
          strokeDasharray="3 3"
          strokeWidth="1.5"
        />
      ) : (
        <>
          {studio ? (
            <>
              <Bed x={6} y={3} scale={1.28} />
              <Bath x={88} y={1} scale={1.2} />
              <Kitchen x={112} y={42} scale={1.2} />
              <Table x={83} y={63} scale={1.12} />
              <Plant x={72} y={9} />
              <path d="M1 51H42M86 0V40H89M104 40H128" strokeWidth="2.3" />
              <path d="M89 40V25A15 15 0 0 1 104 40" />
            </>
          ) : large ? (
            <>
              <Bed x={4} y={2} scale={0.94} />
              <Bed x={47} y={2} scale={0.9} single />
              <path d="M76 4H84V27H76ZM76 15H84" fill={oak} />
              <Bath x={88} y={1} scale={1.17} />
              <Kitchen x={115} y={42} scale={1.04} />
              <Table x={86} y={64} />
              <path
                d="M0 46H27M38 46H47M58 46H86M43 0V46M86 0V46M86 39H90M102 39H128"
                strokeWidth="2.4"
              />
              <path d="M27 46A11 11 0 0 1 38 35V46M47 46V35A11 11 0 0 1 58 46M90 39V27A12 12 0 0 1 102 39" />
            </>
          ) : (
            <>
              <Bed x={6} y={2} scale={1.08} />
              <Bath x={51} y={1} scale={1.07} />
              <Kitchen x={112} y={3} scale={1.18} />
              <Table x={95} y={62} scale={1.08} />
              <Plant x={96} y={9} />
              <path
                d="M0 48H32M45 48H50V0M50 36H53M66 36H86V0"
                strokeWidth="2.4"
              />
              <path d="M32 48A13 13 0 0 1 45 35V48M53 36V23A13 13 0 0 1 66 36" />
            </>
          )}
          <Living x={8} y={57} scale={1.21} />
          <rect x="13" y="49" width="32" height="4" rx=".5" fill="#ce915c" />
          <path d="M18 51H40" strokeWidth="1.6" />
          <Plant x={117} y={91} />
          <path d="M66 100V85A15 15 0 0 1 81 100" />
          <path d="M65 100H82" stroke="#fff4dd" strokeWidth="4" />
        </>
      )}
      <path
        d={outline ? "M0 0H128V100H0Z" : "M66 100H0V0H128V100H81"}
        strokeWidth="3.5"
        strokeLinejoin="miter"
      />
      <path
        d="M0 9V34M0 62V86M95 100H114M52 0H74"
        stroke="#fff"
        strokeWidth="3.7"
      />
      <path d="M0 9V34M0 62V86M95 100H114M52 0H74" strokeWidth=".85" />
    </svg>
  );
}
