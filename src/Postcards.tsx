// Small original travel posters. All geometry is local, including the offline build.
const repeat = (count: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: count }, (_, i) => <g key={i}>{draw(i)}</g>);

function Birds({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      stroke="#244259"
      strokeWidth="1.7"
      fill="none"
      strokeLinecap="round"
      d="M0 5q5-1 8 3Q10 2 15 2m4 10q4-1 6 2 2-4 5-4M22-5q3 0 5 2 1-3 5-4"
    />
  );
}
function Cloud({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill="#fff9e6"
      opacity=".92"
      d="M0 0q1-6 12-6c2-9 12-11 20-8 9-22 40-20 45 4q16-2 23 10Z"
    />
  );
}
function Town({ y, seed = 1 }: { y: number; seed?: number }) {
  return repeat(16, (i) => {
    const h = 10 + ((i * 19 + seed * 3) % 23);
    return (
      <g transform={`translate(${i * 21 - 5} ${y - h})`}>
        <path
          fill={
            ["#fff2cd", "#fba064", "#eb7652", "#ffcc7c", "#fff2cd"][
              (seed + i) % 5
            ]
          }
          d="M0 0h22v48H0z"
        />
        <path fill="#9d4040" d="M-1 0l6-5h12l6 5Z" />
        <path
          fill="#5a424c"
          d="M4 5h3v6H4zM13 5h3v6h-3zM4 15h3v6H4zM13 15h3v6h-3z"
        />
        <path fill="#523658" opacity=".22" d="M17 0h5v40h-5z" />
      </g>
    );
  });
}
function Trees({
  y,
  x = 0,
  n = 16,
  color = "#0a605f",
}: {
  y: number;
  x?: number;
  n?: number;
  color?: string;
}) {
  return (
    <g fill={color}>
      {repeat(n, (i) => (
        <circle cx={x + i * 23} cy={y - ((i * 17) % 10)} r={13 + (i % 6)} />
      ))}
    </g>
  );
}
function Palm({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 100Q6 53-1 0h4q9 55 2 100Z" fill="#573442" />
      <path
        fill="#0c4044"
        d="M0 1Q-25-15-43 19q17-13 22-11l7-7-3 6 16-5Q-32 10-25 43l9-18 1-8 1 4L0 4q-9 18 2 31L3 6q14 6 22 30Q25 12 9 4q18 1 35 15Q32-4 12 0l15-9v-4l4 2 15-6Q19-24 3-3q4-16 20-25Q5-28-1-8q-8-27-33-23l17 11 6 1-3 2 10 14Q-23-23-48-12Z"
      />
    </g>
  );
}
function Water({ y, color = "#2897b8" }: { y: number; color?: string }) {
  return (
    <g>
      <path fill={color} d={`M0 ${y}h320v45H0z`} />
      {repeat(26, (i) => (
        <rect
          x={((i * 79) % 323) - 9}
          y={y + 2 + ((i * 13) % 31)}
          width={8 + ((i * 11) % 34)}
          height={i % 3 === 0 ? 2 : 1}
          fill="#f2ffff"
          opacity={i % 3 === 0 ? 0.85 : 0.48}
        />
      ))}
    </g>
  );
}
function Madrid() {
  return (
    <>
      <Cloud x={-34} y={46} />
      <Cloud x={135} y={53} s={0.67} />
      <Birds x={114} y={28} />
      <path
        fill="#769ebe"
        d="M0 85l61-26 46 27 66-21 56 18 38-20 55 10v80H0Z"
      />
      <Town y={112} />
      {repeat(4, (i) => (
        <g transform={`translate(${i * 33 - 10} ${47 + i * 12})`}>
          <path fill="#fff1cd" d="M0 0l38 10v115H0z" />
          <path fill="#bb6651" d="M-2-2l41 11v6L-2 4z" />
          {repeat(4, (k) => (
            <path
              transform={`translate(0 ${k * 18})`}
              d="M5 11l6 2v10l-6-2zm15 4 6 2v10l-6-2z"
              fill="#524959"
            />
          ))}
          <path d="M28 10l10 3v100H28z" fill="#edb879" />
        </g>
      ))}
      <path fill="#da8256" d="M263 58h57v100h-57z" />
      <path d="M270 58l12-16h38v17" fill="#303c57" />
      <path
        d="M263 64h57M263 83h57M263 102h57M263 121h57"
        stroke="#ffe0a2"
        strokeWidth="4"
      />
      {repeat(4, (i) => (
        <path
          d="M0 66v13m0 7v12m0 8v12"
          stroke="#553742"
          strokeWidth="7"
          transform={`translate(${275 + i * 13})`}
        />
      ))}
      <path fill="#ffefc9" d="M119 150V91l46-22h77l49 18v65Z" />
      <path fill="#d78550" d="M232 72l59 15v65h-59z" />
      {repeat(9, (i) => (
        <path
          transform={`translate(${125 + i * 19} ${Math.abs(4 - i) * 4})`}
          fill="#65404a"
          d="M0 146v-53a5 5 0 0 1 10 0v53z"
        />
      ))}
      <path
        d="M117 93l50-24h65l61 20M117 127l50-18h65l61 14"
        stroke="#d08a50"
        strokeWidth="5"
        fill="none"
      />
      <path fill="#23374a" d="M166 70q-1-32 30-42l4-9 4 9q29 8 30 42Z" />
      <path
        fill="#ffbd45"
        d="M174 68q0-24 22-40-29 11-27 40zm18 0q-1-29 7-41-14 16-12 41zm22 0q0-27-11-40 16 15 16 40z"
      />
      <path
        d="M167 65q33-11 66 0M171 50q29-10 58 0"
        fill="none"
        stroke="#ffa73c"
        strokeWidth="3"
      />
      <path
        d="M196 29l2-12q-9-3-13-15l14 9 3-4 1 5 13-10q-2 10-12 16l2 11Z"
        fill="#203044"
      />
      <path d="M163 73q34-14 74 0v80h-74Z" fill="#ffd691" />
      <path d="M202 68q18-1 35 5v80h-35Z" fill="#df9056" />
      {repeat(5, (i) => (
        <g transform={`translate(${168 + 14 * i} ${Math.abs(i - 2) * 2})`}>
          <path d="M0 104V82q4-11 9 0v22Z M0 147v-28h9v28" fill="#3c3540" />
          <path d="M-2 73v34m0 8v32" stroke="#fff1cb" strokeWidth="5" />
        </g>
      ))}
      <path
        d="M159 76q40-13 81 0m-81 36q40-8 81 0m-81 22q40-7 81 0"
        stroke="#fff3cd"
        strokeWidth="6"
        fill="none"
      />
      <Trees x={-5} y={141} n={6} />
      <Trees x={270} y={142} n={4} color="#174455" />
    </>
  );
}
function Barcelona() {
  return (
    <>
      <Cloud x={246} y={36} />
      <Cloud x={87} y={61} s={0.72} />
      <Birds x={37} y={34} />
      <path
        fill="#6ba6aa"
        d="M0 78q34-35 77-11t68 8l47-18 28 11q50-37 100 0v64H0"
      />
      <path fill="#328489" d="M0 60l71 29 74-11 86 13q46-34 89-21v65H0" />
      <Town y={115} seed={3} />
      <Trees y={125} color="#1a665b" />
      <path fill="#bd5b36" d="M168 100l21-49 14 24 11-23 27 48v36h-73Z" />
      {[
        [201, 11],
        [172, 27],
        [229, 23],
        [145, 43],
        [158, 35],
        [187, 38],
        [215, 38],
        [244, 33],
        [257, 46],
      ].map(([x, y], i) => (
        <g
          transform={`translate(${x} ${y}) scale(${i === 0 ? 1.28 : 0.89})`}
          key={x}
        >
          <path fill="#ffcc72" d="M-9 86l3-51 6-31 6 31 4 51Z" />
          <path fill="#ae4c31" d="M-1 6l7 28 4 53H0z" />
          <path
            fill="#80342d"
            d="M-4 28h2v13h-2zm0 17h2v12h-2zm6-9h2v20H2zM-6 62h3v15h-3zM2 62h3v15H2z"
          />
          <path stroke="#e87031" strokeWidth="2.6" d="M0 0v14M-4 4h8" />
          <circle r="2" fill="#f9d264" />
        </g>
      ))}
      <path fill="#ffa542" d="M139 135l18-43 11 14 29-44 17 42 13-24 30 55Z" />
      <path fill="#a63d30" d="M163 132l32-63 25 62Z" />
      <path fill="#ffca70" d="M173 134l22-54 15 53Z" />
      <path d="M183 137v-22l11-19 10 19v20Z" fill="#6e342e" />
      <Town y={155} seed={4} />
      <Trees x={0} n={5} y={111} />
      <Trees x={272} n={4} y={111} />
      <path fill="#ee7555" d="M0 110q43-2 74 12t99 3q92-17 147-6v35H0Z" />
      <path
        d="M-6 112q44-4 80 10t99 3q92-17 153-5"
        fill="none"
        stroke="#fff3ce"
        strokeWidth="12"
      />
      <path
        d="M-6 112q44-4 80 10t99 3q92-17 153-5"
        fill="none"
        stroke="#118099"
        strokeWidth="7"
        strokeDasharray="9 4 4 8"
      />
      <Palm x={29} y={78} s={0.8} />
    </>
  );
}
function Valencia() {
  return (
    <>
      <Cloud x={60} y={44} s={0.7} />
      <Birds x={220} y={28} />
      <Town y={112} />
      <Trees y={106} color="#368681" />
      <Water y={104} color="#20b9be" />
      <path d="M-12 99Q56 93 183 15Q137 86 105 102Z" fill="#ecffff" />
      <path d="M8 99Q74 88 165 32L101 101Z" fill="#478aae" />
      {repeat(11, (i) => (
        <path
          d={`M${23 + i * 8} 101L${44 + i * 12} ${90 - i * 5.7}`}
          stroke="#bce6ed"
          strokeWidth="3"
        />
      ))}
      <path fill="#0e627d" d="M99 104Q180 2 288 104Z" />
      <path fill="#3c99b1" d="M176 105Q204 22 268 105Z" />
      <path d="M96 104Q180-10 294 104Q194 30 96 104Z" fill="#fafff7" />
      <path
        d="M152 104Q188 14 263 104M174 104Q207 34 244 104"
        stroke="#dcf4fb"
        strokeWidth="4"
        fill="none"
      />
      {repeat(15, (i) => (
        <path
          stroke="#f8ffff"
          strokeWidth="2"
          d={`M${106 + i * 12} 103l${(i - 7) * -1.6} ${-6 - Math.sin((i / 14) * Math.PI) * 29}`}
        />
      ))}
      <path d="M0 104H320" stroke="#fff" strokeWidth="5" />
      <path d="M106 108q77 53 187 0Z" fill="#056899" opacity=".38" />
      <path
        d="M121 111h137m-118 6h128m-91 8h24"
        stroke="#7ee1d9"
        strokeWidth="3"
      />
      <Palm x={302} y={70} s={0.79} />
    </>
  );
}
function Sevilla() {
  return (
    <>
      <Cloud x={104} y={42} s={0.75} />
      <Birds x={39} y={30} />
      <Town y={110} />
      <Trees y={119} />
      <path
        d="M27 130V97l19-20 15 13 13-25 13 22 9-10 27 34 14-50 13 20 18-16 57 42v31"
        fill="#ce7840"
      />
      <path
        fill="#ffce74"
        d="M49 138V98l12-16 14 16 15-7 17 16 33-37 49 36v31Z"
      />
      {repeat(6, (i) => (
        <path
          d="M0 0v-29l4-6 4 6V0Z"
          fill="#963d36"
          transform={`translate(${58 + i * 21} 135)`}
        />
      ))}
      <path d="M172 134V51h36v84Z" fill="#ffe2a0" />
      <path d="M195 134V51h14v84Z" fill="#b34f34" />
      {repeat(4, (i) => (
        <path
          transform={`translate(0 ${i * 15})`}
          d="M176 73v-8l3-5 3 5v8zm10 0v-8l3-5 3 5v8zm14 0v-8l2-5 2 5v8z"
          fill="#9a4935"
        />
      ))}
      <path
        d="M168 55h44v-4h-5V32h-8V20h-6V9h-5v11h-7v12h-9v19h-4Z"
        fill="#f3a347"
      />
      <path
        d="M175 49V38a3 3 0 0 1 6 0v11zm11 0V38a3 3 0 0 1 6 0v11zm12 0V38a3 3 0 0 1 6 0v11zm-11-20v-6h6v6Z"
        fill="#73333a"
      />
      <path
        stroke="#824038"
        d="M190 13V2M169 52h42m-35-20h29m-26-12h22"
        strokeWidth="2.5"
      />
      <path
        d="M0 114l35-13 34 19 56-15 58 17 42-19 44 14 51-19v49H0"
        fill="#fff0c1"
      />
      <Trees x={0} y={147} color="#206458" />
      <Palm x={256} y={63} s={0.94} />
      <Palm x={292} y={91} s={0.7} />
      <Trees x={-8} n={3} y={128} color="#18484a" />
    </>
  );
}
function Islands() {
  return (
    <>
      <Cloud x={104} y={38} s={0.67} />
      <Birds x={230} y={30} />
      <path
        fill="#ad6673"
        d="M0 78l49-18 25-2 42-18 13 10 10-1 48 30 49 12H0"
      />
      <path fill="#644569" d="M0 61l43-8 43 21 55-4 56 18H0" />
      <Water y={83} color="#168fa3" />
      <path fill="#ffe397" d="M0 83q64-1 118 18t113 5q57-10 89-5v50H0" />
      <path fill="#ec8746" d="M0 103q53-27 150 8t170 5v38H0" />
      <path fill="#ffbf59" d="M0 119q71 18 153 1t167-1v38H0" />
      <path fill="#ce5942" d="M143 146q100-46 177-20v26" />
      <Palm x={70} y={32} s={1.18} />
      <Palm x={23} y={60} s={0.73} />
      <Trees x={-2} n={6} y={154} color="#193e4d" />
    </>
  );
}
function Bilbao() {
  return (
    <>
      <Cloud x={63} y={40} />
      <Birds x={21} y={20} />
      <path
        fill="#5c9993"
        d="M0 54l30-13 56 22 33-11 38 11 80-31 45 14 38-18v94H0"
      />
      <path fill="#165c65" d="M0 48l66 36 42-20 27 4 57 19 89-25 39-12v64H0" />
      <Town y={112} />
      <path
        d="M214 94q39-27 52-76 7 47 58 76m-57-67v71m-19-4 18-68 24 68"
        fill="none"
        stroke="#d53e34"
        strokeWidth="4"
      />
      <path stroke="#843e37" strokeWidth="7" d="M203 93h117" />
      <path fill="#194358" d="M32 116V79l69-15 33-25 37 31 43-7 12 54Z" />
      <path
        fill="#e1f2eb"
        d="M32 87q21-1 48-36l37 28-62 32zM87 52q51-37 99 5l-20 42Z"
      />
      <path
        fill="#91b8be"
        d="M87 52q36-20 52-6l27 53-52-19ZM25 85q18-4 54-29l8 49-54 7Z"
      />
      <path
        fill="#fdf1c9"
        d="M82 79q31-26 72-13l9 23-63 25ZM141 87q50-5 75-36l9 55-63 11Z"
      />
      <path
        fill="#91b8be"
        d="M141 87q56 5 75-36l-9 60-47 8ZM90 90q16-13 64-24l-19 45-30 3Z"
      />
      <path fill="#456381" d="M69 118l-6-38 37 29q61-34 95-9l-7 18Z" />
      <Trees x={229} y={115} n={6} />
      <Trees x={-7} y={118} n={3} />
      <Water y={117} />
    </>
  );
}
function Malaga() {
  return (
    <>
      <Cloud x={-20} y={44} />
      <Birds x={125} y={28} />
      <path fill="#6b91b6" d="M0 45l72 19 53-17 44 14 60 17 51 9v32H0Z" />
      <path fill="#337b88" d="M0 53q69-6 114 23t99 20v17H0Z" />
      <Town y={115} seed={4} />
      <Water y={99} />
      {repeat(4, (i) => (
        <path
          key={i}
          fill="#fff6d8"
          transform={`translate(${49 + i * 46} ${115 + (i % 2) * 13})`}
          d="M0 0h25l-5 4H4ZM12-25V-3H0Zm2 5 8 17h-8Z"
        />
      ))}
      <path d="M246 64h21l7 55h-34Z" fill="#ffffec" />
      <path fill="#89b2c8" d="M258 64h9l7 55h-14Z" />
      <path fill="#263e55" d="M249 62V49l7-7 8 7v13h9v5h-32v-5Z" />
      <path d="M252 52h8v9h-8z" fill="#ffd46d" />
      <path stroke="#254058" strokeWidth="4" d="M253 79v7m0 9v7" />
      <path fill="#fff1ce" d="M222 124v-17h69v17Z" />
      <path fill="#cb5636" d="M212 108l12-6h65l13 6Z" />
      <path d="M320 115q-57-3-99 4l-89 26h188" fill="#d68250" />
      <Palm x={38} y={53} />
      <Palm x={3} y={74} s={0.77} />
      <Trees y={146} x={-4} n={4} color="#17535a" />
    </>
  );
}
function Zaragoza() {
  return (
    <>
      <Cloud x={171} y={49} />
      <Birds x={260} y={23} />
      <Town y={121} />
      <path fill="#d06643" d="M49 117V72l101-17 81 20v44" />
      {[65, 95, 156, 194, 225].map((x, i) => (
        <g
          key={x}
          transform={`translate(${x} ${i === 2 ? 50 : 75}) scale(${i === 2 ? 1.4 : 0.9})`}
        >
          <path fill="#ffbe67" d="M-21 45V0h42v45Z" />
          <path d="M-24 0Q-22-17-4-20l4-13 5 13Q23-17 24 0Z" fill="#157789" />
          <path
            d="M-14 0q1-14 13-21Q-9-7-8 0ZM6 0Q7-10 2-21q10 9 10 21Z"
            fill="#ffcc5d"
          />
          <path
            stroke="#863438"
            strokeWidth="5"
            d="M-13 5v12M-2 5v12M10 5v12"
          />
        </g>
      ))}
      {[48, 114, 200, 243].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 === 0 ? 10 : 21})`}>
          <path fill="#ffd486" d="M-8 96V30H8v66Z" />
          <path fill="#be603b" d="M2 96V30h6v66Z" />
          <path fill="#155468" d="M-11 31l6-12L0 0l6 19 5 12Z" />
          <path
            stroke="#894339"
            d="M-11 52h22M-10 32h20m-12 5v10"
            strokeWidth="4"
          />
        </g>
      ))}
      <Trees y={114} color="#714446" />
      <Water y={110} color="#547ea3" />
      <path fill="#944139" d="M0 101h320v35H0" />
      <path stroke="#ef9a59" strokeWidth="6" d="M0 102h320" />
      {repeat(5, (i) => (
        <path
          transform={`translate(${i * 69 - 11})`}
          d="M0 142q28-62 57 0"
          fill="#4a7294"
          stroke="#fabc75"
          strokeWidth="6"
        />
      ))}
    </>
  );
}
const scenes: Record<string, [string, string, number, number, React.FC]> = {
  "28": ["#72baf5", "#fff1d2", 65, 48, Madrid],
  "08": ["#68cfd4", "#ffedb9", 109, 41, Barcelona],
  "46": ["#7fc4ee", "#e8faed", 53, 56, Valencia],
  "41": ["#ffab80", "#ffe0a2", 108, 55, Sevilla],
  "29": ["#75c6ed", "#e4f7eb", 206, 49, Malaga],
  "48": ["#99d6d3", "#fff0c1", 206, 38, Bilbao],
  gc: ["#ff997c", "#ffe2a1", 197, 56, Islands],
  "50": ["#f5a296", "#ffe1bf", 83, 50, Zaragoza],
};
// Provincial landscape variations, not depictions of individual monuments.
function landscape(id: string): (typeof scenes)[string] {
  const n = Number(id),
    north = ["15", "27", "33", "36", "39", "20"].includes(id),
    beach = [
      "03",
      "04",
      "07",
      "11",
      "12",
      "17",
      "18",
      "21",
      "30",
      "35",
      "38",
      "43",
      "51",
      "52",
    ].includes(id),
    peaks = [
      "01",
      "05",
      "09",
      "18",
      "20",
      "22",
      "24",
      "25",
      "26",
      "31",
      "32",
      "33",
      "34",
      "39",
      "40",
      "42",
      "44",
    ].includes(id),
    plains = ["02", "13", "16", "19", "45"].includes(id);
  const coast = north || beach;
  const hill = north
    ? "#4a937e"
    : beach
      ? "#6a9caa"
      : peaks
        ? "#707ba0"
        : "#cf804e";
  const x = 56 + ((n * 73) % 205);
  function Scene() {
    return (
      <>
        <Cloud
          x={n % 2 ? 175 : 11}
          y={22 + (n % 16)}
          s={0.68 + (n % 4) * 0.11}
        />
        <Birds x={x > 140 ? 42 : 245} y={25 + (n % 24)} />
        <g transform={n % 2 ? "translate(320 0) scale(-1 1)" : undefined}>
          {peaks ? (
            <>
              <path
                fill={hill}
                d="M-5 80 46 41 72 56 119 14 178 65 211 44 260 77 296 58 322 80V144H0Z"
              />
              <path
                fill="#fff1d2"
                d="M84 45 119 14 152 43 123 31 117 38 107 34Z"
              />
            </>
          ) : (
            <path fill={hill} d="M0 75Q65 39 118 68T238 59T340 68V140H0Z" />
          )}
          <path
            fill={north ? "#1e665f" : peaks ? "#485878" : "#984659"}
            d="M0 83Q37 50 130 81T330 56V140H0Z"
          />
          <Town y={112} seed={n} />
          <g transform={`translate(${x} ${5 + (n % 10)})`}>
            {plains ? (
              <>
                <path d="M-21 100 -13 56 13 56 21 100Z" fill="#fff8d8" />
                <path d="M-17 57 0 36 17 57Z" fill="#31556c" />
                <path d="M-4 102V89a5 5 0 0 1 10 0v13" fill="#74373e" />
                <g
                  transform={`translate(0 60) rotate(${n * 7})`}
                  stroke="#673840"
                  strokeWidth="3"
                >
                  {repeat(4, (i) => (
                    <path
                      transform={`rotate(${i * 90})`}
                      d="M0 0v-43h6v32H0"
                      fill="#f3b974"
                    />
                  ))}
                </g>
              </>
            ) : coast ? (
              <>
                <path fill="#fff2c7" d="M-13 100 -7 48H7L13 100Z" />
                <path
                  fill="#d55b40"
                  d="M-8 56H8L10 69H-10ZM-11 84H11L13 98H-13ZM-13 38 0 29 13 38Z"
                />
                <path
                  stroke="#273946"
                  fill="#ffdd80"
                  strokeWidth="3"
                  d="M-13 48H13M-7 47V38H7V47"
                />
              </>
            ) : (
              <>
                <path d="M-27 100V66H10V35H30V100Z" fill="#ffcc72" />
                <path
                  fill="#bd553b"
                  d="M-33 68 -9 51 12 68ZM7 36 20 12 33 36ZM22 37H30V100H22Z"
                />
                <path
                  fill="#523751"
                  d="M-13 100V85a6 6 0 0 1 12 0v15M16 53V44a4 4 0 0 1 8 0v9Z"
                />
              </>
            )}
          </g>
          {coast ? (
            <>
              <Water y={108} color={north ? "#247785" : "#128eb2"} />
              <path d="M60 121h41l-6 7H66Z" fill="#254353" />
              <path fill="#fff1bc" d="M79 119H62L79 95ZM82 119V99L98 119Z" />
              {beach && <Palm x={294} y={62} s={0.9} />}
            </>
          ) : (
            <>
              <Trees y={127} color={peaks ? "#255456" : "#737e44"} />
              <path
                fill={peaks ? "#e1ab64" : "#f9b951"}
                d="M0 119Q108 115 320 144H0Z"
              />
              <path fill="#143f46" d="M0 151Q200 105 320 119V147Z" />
              {repeat(4, (i) => (
                <ellipse
                  cx={30 + i * 18}
                  cy={99 + i * 5}
                  rx={6}
                  ry={31 - i * 3}
                  fill="#17494a"
                />
              ))}
            </>
          )}
        </g>
      </>
    );
  }
  return [
    north ? "#83cbd3" : peaks ? "#94c1eb" : n % 2 ? "#f39777" : "#72cbda",
    n % 2 ? "#ffde9a" : "#fee8c9",
    318 - x,
    33 + (n % 17),
    Scene,
  ];
}

export function Postcard({ id }: { id: string }) {
  const [top, bottom, x, y, Scene] = scenes[id] ?? landscape(id);
  return (
    <svg
      className="postcard"
      aria-hidden="true"
      viewBox="0 0 320 140"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={"sky" + id} x2="0" y2="100%">
          <stop stopColor={top} />
          <stop offset="75%" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="320" height="140" fill={`url(#sky${id})`} />
      <circle cx={x} cy={y} r={25} fill="#fff5c3" />
      <Scene />
    </svg>
  );
}
