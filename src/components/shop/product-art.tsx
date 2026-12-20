import { type ComponentProps, type CSSProperties, type ReactNode, useId } from 'react';
import { cn } from '@/lib/utils';
import styles from './shop.module.css';

// The products are drawn, not photographed. Each one gets its colours from the tone that the API
// gives it: every shade is that tone mixed with warm light or with shadow. All of them stand on the
// same ground line, so they can share a shelf.

const WIDTH = 240;
const HEIGHT = 280;
/** Where an object stands, in its own drawing. */
const GROUND = 256;

const lit = (percent: number) => `color-mix(in oklab, var(--tone) ${percent}%, #fff3d9)`;
const dim = (percent: number) => `color-mix(in oklab, var(--tone) ${percent}%, #1b0d05)`;

const TONE = /^#[0-9a-f]{6}$/i;
export const toneStyle = (tone: string) =>
  ({ '--tone': TONE.test(tone) ? tone : '#8a5a2b' }) as CSSProperties;

/** A leaf of the sidr tree with its three veins, and a crystal of salt. */
export function Emblem({ className, ...props }: ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden {...props}>
      <path d="M14.5 2.5C5.5 8 3.5 17 8 27 17.500 23 20 12.500 14.500 2.500Z" fill="currentColor" />
      <path
        d="M14.300 5.500C11.500 12 9.300 18 8.200 25.500M13.400 6.200C9.200 11 7.300 16.500 7.200 22.500M14.900 6.500C15 12.500 13.200 18.500 10 23.500"
        fill="none"
        stroke="var(--emblem-vein, var(--background))"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path d="M23.500 15.500 29.500 21.500 23.500 27.500 17.500 21.500Z" fill="currentColor" />
      <path
        d="M23.500 15.500 25.700 21.500 23.500 27.500M17.500 21.500H29.500"
        fill="none"
        stroke="var(--emblem-vein, var(--background))"
        strokeWidth=".9"
      />
    </svg>
  );
}

function Stops({ stops }: { stops: readonly (readonly [number, string, number?])[] }) {
  return stops.map(([offset, color, opacity]) => (
    <stop key={offset} offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
  ));
}

function Paint({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}body`}>
        <Stops
          stops={[
            [0, dim(56)],
            [0.14, dim(86)],
            [0.28, lit(58)],
            [0.4, 'var(--tone)'],
            [0.8, dim(70)],
            [1, dim(44)],
          ]}
        />
      </linearGradient>
      <linearGradient id={`${id}glass`}>
        <Stops
          stops={[
            [0, dim(62), 0.95],
            [0.12, lit(70), 0.8],
            [0.26, lit(34), 0.78],
            [0.42, lit(72), 0.78],
            [0.82, dim(84), 0.86],
            [1, dim(58), 0.95],
          ]}
        />
      </linearGradient>
      <linearGradient id={`${id}paper`}>
        <Stops
          stops={[
            [0, '#dcc9a6'],
            [0.28, '#fdf6e6'],
            [0.7, '#f0e2c6'],
            [1, '#d0bb95'],
          ]}
        />
      </linearGradient>
      <linearGradient id={`${id}metal`}>
        <Stops
          stops={[
            [0, '#7b5a22'],
            [0.26, '#fbe6a8'],
            [0.5, '#cfa045'],
            [1, '#684a18'],
          ]}
        />
      </linearGradient>
      <linearGradient id={`${id}wood`}>
        <Stops
          stops={[
            [0, '#6b4324'],
            [0.28, '#dcb07c'],
            [0.6, '#b07e4c'],
            [1, '#5a371c'],
          ]}
        />
      </linearGradient>
      <radialGradient id={`${id}flame`} cx=".5" cy=".72" r=".7">
        <Stops
          stops={[
            [0, '#fffbe2'],
            [0.4, '#ffe08a'],
            [1, '#f58b1c'],
          ]}
        />
      </radialGradient>
      <radialGradient id={`${id}halo`}>
        <Stops
          stops={[
            [0, '#ffe3a1', 0.95],
            [0.3, '#ffbd5c', 0.42],
            [1, '#ff9f38', 0],
          ]}
        />
      </radialGradient>
      <radialGradient id={`${id}shadow`}>
        <Stops
          stops={[
            [0, '#120a04', 0.55],
            [0.6, '#120a04', 0.24],
            [1, '#120a04', 0],
          ]}
        />
      </radialGradient>
    </defs>
  );
}

function Label({ id, x, y, w, h }: { id: string; x: number; y: number; w: number; h: number }) {
  const size = Math.min(w * 0.56, h * 0.6);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="2.500" fill={`url(#${id}paper)`} />
      <rect
        x={x + 3.5}
        y={y + 3.5}
        width={w - 7}
        height={h - 7}
        rx="1"
        fill="none"
        strokeWidth=".8"
        style={{ stroke: dim(72), strokeOpacity: 0.45 }}
      />
      <Emblem
        x={x + (w - size) / 2}
        y={y + h * 0.12}
        width={size}
        height={size}
        style={{ color: dim(78), '--emblem-vein': '#f7ecd6' } as CSSProperties}
      />
      <path
        d={`M${x + w * 0.24} ${y + h * 0.79}h${w * 0.52}M${x + w * 0.34} ${y + h * 0.87}h${w * 0.32}`}
        strokeWidth="1.600"
        strokeLinecap="round"
        style={{ stroke: dim(72), strokeOpacity: 0.6 }}
      />
    </g>
  );
}

function Candle({ id }: { id: string }) {
  return (
    <>
      <circle className={styles.glow} cx="120" cy="84" r="118" fill={`url(#${id}halo)`} />
      <path d="M60 116h120v120a20 20 0 0 1-20 20H80a20 20 0 0 1-20-20Z" fill={`url(#${id}body)`} />
      <path d="M66 124h108v10c-30 12-78 12-108 0Z" style={{ fill: lit(46) }} opacity=".55" />
      <ellipse cx="120" cy="116" rx="60" ry="13" style={{ fill: dim(60) }} />
      <ellipse cx="120" cy="119" rx="52" ry="9.500" fill="#f7dfb2" />
      <ellipse cx="120" cy="119" rx="25" ry="5" fill="#fffbe8" />
      <path d="M120 119c-1-5 1-8 0-14" stroke="#3a2413" strokeWidth="2.600" fill="none" />
      <path
        className={styles.flame}
        d="M120 60c9 15 14 23 14 32a14 14 0 0 1-28 0c0-9 5-17 14-32Z"
        fill={`url(#${id}flame)`}
      />
      <path
        d="M60 116a60 13 0 0 0 120 0"
        fill="none"
        strokeWidth="1.800"
        style={{ stroke: lit(38) }}
      />
      <Label id={id} x={86} y={152} w={68} h={78} />
    </>
  );
}

function Soap({ id }: { id: string }) {
  const bars = [
    { x: 38, y: 204, w: 164 },
    { x: 48, y: 153, w: 152 },
    { x: 40, y: 102, w: 158 },
  ];
  return (
    <>
      {bars.map(({ x, y, w }) => (
        <g key={y}>
          <rect x={x} y={y} width={w} height="52" rx="15" fill={`url(#${id}body)`} />
          <rect
            x={x + 8}
            y={y + 4}
            width={w - 16}
            height="11"
            rx="5.500"
            opacity=".5"
            style={{ fill: lit(30) }}
          />
          <path
            d={`M${x + 16} ${y + 44}h${w - 32}`}
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".45"
            style={{ stroke: dim(50) }}
          />
        </g>
      ))}
      <path d="M88 99h66v157H88Z" fill={`url(#${id}paper)`} />
      <path d="M88 153h66M88 204h66" stroke="#8c7448" strokeOpacity=".35" strokeWidth="1.500" />
      <path d="M92 99v157M150 99v157" strokeWidth="1" style={{ stroke: dim(72) }} opacity=".4" />
      <Emblem
        x="99"
        y="156"
        width="44"
        height="44"
        style={{ color: dim(74), '--emblem-vein': '#f7ecd6' } as CSSProperties}
      />
    </>
  );
}

function Scrub({ id }: { id: string }) {
  const crystals = [
    [78, 176, 6],
    [94, 164, 4.5],
    [166, 170, 6],
    [152, 160, 4],
    [72, 206, 5],
    [170, 204, 5],
    [164, 228, 6],
    [78, 232, 6],
    [108, 156, 4],
    [134, 158, 5],
  ];
  return (
    <>
      <path
        d="M56 140c0-16 10-24 24-26h80c14 2 24 10 24 26v96a20 20 0 0 1-20 20H76a20 20 0 0 1-20-20Z"
        fill={`url(#${id}glass)`}
      />
      <path
        d="M64 154c18-8 34 5 56-1s40-5 56 2v79a14 14 0 0 1-14 14H78a14 14 0 0 1-14-14Z"
        style={{ fill: lit(26) }}
        opacity=".92"
      />
      {crystals.map(([x, y, size]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x} ${y - size}l${size} ${size}-${size} ${size}-${size}-${size}Z`}
          style={{ fill: lit(64) }}
          opacity=".75"
        />
      ))}
      <path d="M68 138v96" stroke="#fff" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
      <rect x="66" y="78" width="108" height="36" rx="8" fill={`url(#${id}wood)`} />
      <path d="M70 90h100M72 101h96" stroke="#4e2f17" strokeOpacity=".28" strokeWidth="1.500" />
      <Label id={id} x={89} y={166} w={62} h={70} />
      <path d="M196 246l10 10-10 4-10-4ZM214 250l7 6-7 3-7-3ZM34 250l7 6-7 3-7-3Z" fill="#fffaf0" />
      <path d="M196 246v14M214 250v9M34 250v9" stroke="#b9a98a" strokeWidth=".9" />
    </>
  );
}

function Mist({ id }: { id: string }) {
  const drops = [
    [62, 70, 3.6],
    [46, 62, 3],
    [48, 80, 3.4],
    [30, 54, 2.6],
    [28, 72, 3],
    [32, 90, 2.6],
    [12, 46, 2.2],
    [10, 66, 2.4],
    [12, 86, 2.4],
  ];
  return (
    <>
      <g className={styles.mist}>
        {drops.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} style={{ fill: lit(34) }} />
        ))}
      </g>
      <path
        d="M78 134c0-14 8-20 20-22h44c12 2 20 8 20 22v106a16 16 0 0 1-16 16H94a16 16 0 0 1-16-16Z"
        fill={`url(#${id}glass)`}
      />
      <path
        d="M84 150h72v89a12 12 0 0 1-12 12H96a12 12 0 0 1-12-12Z"
        fill={`url(#${id}body)`}
        opacity=".82"
      />
      <ellipse cx="120" cy="150" rx="36" ry="4.500" style={{ fill: lit(48) }} />
      <path
        d="M89 134v100"
        stroke="#fff"
        strokeOpacity=".5"
        strokeWidth="4.500"
        strokeLinecap="round"
      />
      <rect x="102" y="94" width="36" height="19" rx="3" fill={`url(#${id}metal)`} />
      <path
        d="M96 56h42a8 8 0 0 1 8 8v30H96a6 6 0 0 1-6-6V62a6 6 0 0 1 6-6Z"
        fill={`url(#${id}metal)`}
      />
      <rect x="80" y="66" width="11" height="9" rx="2" fill="#6d4f1c" />
      <path d="M96 84h50" stroke="#6d4f1c" strokeOpacity=".5" strokeWidth="1.500" />
      <Label id={id} x={93} y={160} w={54} h={76} />
      <path
        d="M176 256c2-14 14-20 26-16 2 10-8 18-26 16ZM190 238c-4-12 4-20 15-22 5 10-2 20-15 22ZM46 256c-2-9 6-16 17-15 3 8-4 15-17 15Z"
        style={{ fill: lit(58) }}
      />
      <path
        d="M178 254c8-6 14-9 22-12M191 236c4-8 8-13 13-18M48 254c5-4 9-8 13-11"
        fill="none"
        strokeWidth="1.200"
        style={{ stroke: dim(86) }}
        opacity=".5"
      />
    </>
  );
}

function Bakhoor({ id }: { id: string }) {
  const studs = (y: number, from: number, to: number, count: number) =>
    Array.from({ length: count }, (_, index) => (
      <circle
        key={`${y}-${index}`}
        cx={from + ((to - from) * index) / (count - 1)}
        cy={y}
        r="2.600"
        fill="#f6d98f"
      />
    ));
  return (
    <>
      <path
        className={styles.smoke}
        d="M100 88c-26-20 20-32-4-54-10-9-4-20 4-28M108 86c22-18-12-30 8-48 8-8 6-18-2-28"
        fill="none"
        stroke="#fff6e4"
        strokeOpacity=".5"
        strokeWidth="3.500"
        strokeLinecap="round"
      />
      <ellipse className={styles.glow} cx="104" cy="98" rx="46" ry="26" fill={`url(#${id}halo)`} />
      <ellipse cx="104" cy="112" rx="40" ry="10" fill="#2a1207" />
      <ellipse cx="104" cy="110" rx="24" ry="5" fill="#ff9a3d" />
      <path d="M48 82l16 26h80l16-26-8 56-22 42H78l-22-42Z" fill={`url(#${id}body)`} />
      <path d="M78 180h52l5 22H73Z" style={{ fill: dim(64) }} />
      <path d="M73 202h62l18 54H55Z" fill={`url(#${id}body)`} />
      <path d="M64 108h80M57 138h94M73 202h62M57 248h94" stroke="#f6d98f" strokeWidth="2.400" />
      {studs(123, 66, 142, 7)}
      {studs(225, 78, 130, 4)}
      <path d="M104 146l12 13-12 13-12-13Z" fill="#f6d98f" />
      <path d="M104 151l7.500 8-7.500 8-7.500-8Z" fill="#e8f4f2" />
      <g>
        <path d="M168 214h52v36a6 6 0 0 1-6 6h-40a6 6 0 0 1-6-6Z" fill={`url(#${id}paper)`} />
        <rect x="165" y="204" width="58" height="14" rx="4" fill={`url(#${id}metal)`} />
        <path d="M176 172h40v32h-40Z" style={{ fill: lit(62) }} />
        <rect x="173" y="163" width="46" height="12" rx="3.500" fill={`url(#${id}metal)`} />
        <Emblem
          x="181"
          y="223"
          width="26"
          height="26"
          style={{ color: dim(80), '--emblem-vein': '#f7ecd6' } as CSSProperties}
        />
      </g>
    </>
  );
}

function Diffuser({ id }: { id: string }) {
  const reeds = [-64, -42, -18, 8, 34, 60];
  return (
    <>
      {reeds.map((lean, index) => (
        <path
          key={lean}
          d={`M${120 - lean * 0.12} 152L${120 + lean} ${22 + Math.abs(lean) * 0.32 + (index % 2) * 10}`}
          stroke={index % 2 ? '#e2bd84' : '#b98c53'}
          strokeWidth="4.200"
          strokeLinecap="round"
        />
      ))}
      <path
        d="M60 176c0-14 8-22 22-24h76c14 2 22 10 22 24v60a20 20 0 0 1-20 20H80a20 20 0 0 1-20-20Z"
        fill={`url(#${id}glass)`}
      />
      <path
        d="M67 190h106v44a15 15 0 0 1-15 15H82a15 15 0 0 1-15-15Z"
        fill={`url(#${id}body)`}
        opacity=".86"
      />
      <ellipse cx="120" cy="190" rx="53" ry="5" style={{ fill: lit(46) }} />
      <path
        d="M72 178v56"
        stroke="#fff"
        strokeOpacity=".48"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect x="98" y="130" width="44" height="23" rx="4" fill={`url(#${id}wood)`} />
      <path d="M98 140h44" stroke="#4e2f17" strokeOpacity=".35" strokeWidth="1.500" />
      <Label id={id} x={90} y={180} w={60} h={62} />
      <path
        d="M196 256c-6-8-2-19 9-21 7 8 4 19-9 21ZM214 257c-3-7 2-15 11-15 4 7 0 15-11 15Z"
        fill="#9aa65a"
      />
      <path
        d="M198 254c1-7 3-12 7-17M215 255c2-5 5-9 9-12"
        stroke="#5f6b2c"
        strokeWidth="1.200"
        fill="none"
      />
    </>
  );
}

const DRAWINGS: Record<string, (props: { id: string }) => ReactNode> = {
  'oud-candle': Candle,
  'sidr-soap': Soap,
  'sea-salt-scrub': Scrub,
  'rose-mist': Mist,
  'bakhoor-set': Bakhoor,
  'majlis-diffuser': Diffuser,
};

/** The object alone, on its shadow. A product without a drawing of its own is shown as a jar. */
export function ProductArt({
  product,
  tone,
  className,
  ...props
}: Omit<ComponentProps<'svg'>, 'children'> & { product: string; tone: string }) {
  const id = useId().replace(/\W/g, '');
  const Drawing = Object.hasOwn(DRAWINGS, product) ? DRAWINGS[product] : Scrub;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={className}
      style={toneStyle(tone)}
      overflow="visible"
      aria-hidden
      {...props}
    >
      <Paint id={id} />
      <ellipse cx="128" cy={GROUND} rx="104" ry="11" fill={`url(#${id}shadow)`} />
      <Drawing id={id} />
    </svg>
  );
}

/** The object in a niche of its own colour, lit from the upper left. */
export function ProductPicture({
  product,
  tone,
  className,
}: {
  product: string;
  tone: string;
  className?: string;
}) {
  const id = useId().replace(/\W/g, '');
  return (
    <svg
      viewBox="0 0 320 340"
      preserveAspectRatio="xMidYMid slice"
      className={cn(styles.toned, 'block', className)}
      style={toneStyle(tone)}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${id}niche`} x1="0" y1="0" x2="1" y2=".4">
          <stop offset="0" style={{ stopColor: 'var(--niche-deep)' }} />
          <stop offset=".3" style={{ stopColor: 'var(--niche)' }} />
          <stop offset="1" style={{ stopColor: 'var(--field)' }} />
        </linearGradient>
        <clipPath id={`${id}arch`}>
          <path d="M52 292V158C52 100 112 78 160 30c48 48 108 70 108 128v134Z" />
        </clipPath>
      </defs>
      <rect width="320" height="340" style={{ fill: 'var(--field)' }} />
      <g clipPath={`url(#${id}arch)`}>
        <rect width="320" height="340" fill={`url(#${id}niche)`} />
        <path d="M268 60 150 292h200V60Z" fill="#fff6dd" opacity=".14" />
      </g>
      <path
        d="M52 292V158C52 100 112 78 160 30c48 48 108 70 108 128v134"
        fill="none"
        strokeWidth="1.500"
        stroke="#fff6dd"
        strokeOpacity=".35"
      />
      <rect y="290" width="320" height="9" style={{ fill: 'var(--plinth)' }} />
      <rect y="299" width="320" height="41" style={{ fill: 'var(--plinth-front)' }} />
      <ProductArt
        product={product}
        tone={tone}
        x="58"
        y={293 - (GROUND / WIDTH) * 204}
        width="204"
        height={(HEIGHT / WIDTH) * 204}
      />
    </svg>
  );
}

/** Places objects on one ground line inside a larger drawing. */
export const onGround = (x: number, width: number, ground: number) => ({
  x,
  y: ground - (GROUND / WIDTH) * width,
  width,
  height: (HEIGHT / WIDTH) * width,
});
