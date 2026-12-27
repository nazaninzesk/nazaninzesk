import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useAmbientMotion } from "@/app/AmbientMotionProvider";
import {
  SNOW_ACCUMULATION_INTERVAL_MS,
  SNOWMAN_ACCUMULATION_THRESHOLD,
  getSeasonalAccumulationHeight,
  type DayPhase,
  type Season,
} from "@/lib/ambient-motion";

type ParticleKind = "snow" | "leaf" | "petal" | "mote" | "firefly";
type ParticleStyle = CSSProperties & Record<`--${string}`, string>;
interface Particle {
  key: string;
  kind: ParticleKind;
  style: ParticleStyle;
}

const SNOWFLAKE_ANGLES = [0, 60, 120, 180, 240, 300] as const;
const BLOSSOM_PETALS = [0, 72, 144, 216, 288] as const;
const SUNFLOWER_PETALS = Array.from({ length: 12 }, (_, index) => index * 30);

/** Deterministic pseudo-random values keep particle layouts stable between renders. */
const seeded = (seed: number): number => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return value - Math.floor(value);
};

const between = (seed: number, min: number, max: number): number =>
  min + seeded(seed) * (max - min);

const createFallParticle = (
  kind: "snow" | "leaf" | "petal",
  index: number,
  key: string,
): Particle => {
  const base = index + (kind === "snow" ? 17 : kind === "leaf" ? 53 : 89);
  const x = between(base + 0.11, 1, 99);
  const duration =
    kind === "snow"
      ? between(base + 1.37, 16, 28)
      : kind === "leaf"
        ? between(base + 1.37, 12, 22)
        : between(base + 1.37, 17, 29);
  const delay = -between(base + 2.71, 0, duration);
  const opacity =
    kind === "snow"
      ? between(base + 3.19, 0.68, 0.95)
      : kind === "leaf"
        ? between(base + 3.19, 0.46, 0.74)
        : between(base + 3.19, 0.46, 0.72);

  if (kind === "snow") {
    const size = between(base + 4.43, 9, 17);
    const drift = between(base + 5.17, -10, 10);
    const spin = between(base + 6.13, 260, 560) * (seeded(base + 7.07) > 0.5 ? 1 : -1);
    const style: ParticleStyle = {
      "--x": `${x.toFixed(1)}%`,
      "--w": `${size.toFixed(2)}px`,
      "--h": `${size.toFixed(2)}px`,
      "--opacity": opacity.toFixed(2),
      "--duration": `${duration.toFixed(2)}s`,
      "--delay": `${delay.toFixed(2)}s`,
      "--drift": `${drift.toFixed(1)}vw`,
      "--spin": `${spin.toFixed(0)}deg`,
    };
    return { key, kind, style };
  }

  const width = kind === "leaf" ? between(base + 4.43, 10, 17) : between(base + 4.43, 9, 15);
  const height = kind === "leaf" ? width * 0.62 : width * 0.7;
  const drift = between(base + 5.17, -14, 14);
  const sway = between(base + 6.29, 5, 13);
  const spinStart = between(base + 7.03, 40, 130) * (seeded(base + 7.71) > 0.5 ? 1 : -1);
  const spinEnd = spinStart * between(base + 8.41, 2.2, 4.8);
  const style: ParticleStyle = {
    "--x": `${x.toFixed(1)}%`,
    "--w": `${width.toFixed(2)}px`,
    "--h": `${height.toFixed(2)}px`,
    "--opacity": opacity.toFixed(2),
    "--duration": `${duration.toFixed(2)}s`,
    "--delay": `${delay.toFixed(2)}s`,
    "--drift-1": `${(drift * 0.35 + sway).toFixed(1)}vw`,
    "--drift-2": `${(drift * 0.7 - sway).toFixed(1)}vw`,
    "--drift-3": `${drift.toFixed(1)}vw`,
    "--spin-1": `${(spinStart * 0.45).toFixed(0)}deg`,
    "--spin-2": `${(spinStart * 0.8).toFixed(0)}deg`,
    "--spin-3": `${spinEnd.toFixed(0)}deg`,
  };
  return { key, kind, style };
};

const createFloatParticle = (kind: "mote" | "firefly", index: number, key: string): Particle => {
  const base = index + (kind === "mote" ? 131 : 173);
  const x = between(base + 0.31, 3, 97);
  const y = between(base + 1.11, 22, 90);
  const size = kind === "mote" ? between(base + 2.23, 2.5, 5.2) : between(base + 2.23, 2.6, 4.8);
  const duration = between(base + 3.37, 6.5, 13);
  const delay = -between(base + 4.11, 0, duration);
  const opacity =
    kind === "mote" ? between(base + 5.03, 0.26, 0.56) : between(base + 5.03, 0.56, 0.94);
  const lowOpacity = Math.max(0.08, opacity * 0.28);
  const driftX = between(base + 6.17, -9, 9);
  const driftY = -between(base + 7.01, 2.5, 8);
  const glowDuration =
    kind === "mote" ? between(base + 8.19, 3.2, 6) : between(base + 8.19, 2.2, 4.6);
  const style: ParticleStyle = {
    "--x": `${x.toFixed(1)}%`,
    "--y": `${y.toFixed(1)}%`,
    "--w": `${size.toFixed(2)}px`,
    "--opacity": opacity.toFixed(2),
    "--opacity-low": lowOpacity.toFixed(2),
    "--duration": `${duration.toFixed(2)}s`,
    "--glow-duration": `${glowDuration.toFixed(2)}s`,
    "--delay": `${delay.toFixed(2)}s`,
    "--drift-x": `${driftX.toFixed(1)}vw`,
    "--drift-y": `${driftY.toFixed(1)}vh`,
  };
  return { key, kind, style };
};

const buildParticles = (season: Season, phase: DayPhase): Particle[] => {
  const particles: Particle[] = [];
  if (season === "winter") {
    const count = phase === "night" ? 28 : 24;
    for (let index = 0; index < count; index += 1) {
      particles.push(createFallParticle("snow", index, `snow-${index}`));
    }
    return particles;
  }
  if (season === "summer") {
    const kind = phase === "night" ? "firefly" : "mote";
    const count = phase === "night" ? 12 : 10;
    for (let index = 0; index < count; index += 1) {
      particles.push(createFloatParticle(kind, index, `${kind}-${index}`));
    }
    return particles;
  }
  const kind = season === "spring" ? "petal" : "leaf";
  const count = season === "spring" ? 15 : 12;
  for (let index = 0; index < count; index += 1) {
    particles.push(createFallParticle(kind, index, `${kind}-${index}`));
  }
  if (phase === "night") {
    for (let index = 0; index < 6; index += 1) {
      particles.push(createFloatParticle("firefly", index + 20, `firefly-${index}`));
    }
  }
  return particles;
};

const SnowflakeIcon = () => (
  <svg className="ambient-snowflake" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {SNOWFLAKE_ANGLES.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 12 12)`}>
          <path d="M12 2v20" />
          <path d="M12 5.3 9.9 3.2M12 5.3l2.1-2.1M12 8.1 10.1 6.2M12 8.1l1.9-1.9" />
        </g>
      ))}
    </g>
  </svg>
);

const SnowmanArtwork = () => (
  <svg
    className="ambient-vignette ambient-snowman"
    viewBox="0 0 120 150"
    focusable="false"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="138" rx="42" ry="7" className="ambient-snowman__shadow" />
    <path
      d="M37 78 17 64M17 64l-6-8M17 64l-9 2M83 78l20-14M103 64l6-8M103 64l9 2"
      className="ambient-snowman__twig"
    />
    <circle cx="60" cy="108" r="35" className="ambient-snowman__body" />
    <circle cx="60" cy="72" r="26" className="ambient-snowman__body" />
    <circle cx="60" cy="42" r="20" className="ambient-snowman__body" />
    <path d="M43 55c8 6 28 6 36-1l4 8c-10 7-34 7-44 0z" className="ambient-snowman__scarf" />
    <path d="M78 61l7 20-9 3-6-19z" className="ambient-snowman__scarf" />
    <path d="M45 29l3-18h24l3 18z" className="ambient-snowman__hat" />
    <rect x="39" y="25" width="42" height="6" rx="3" className="ambient-snowman__hat" />
    <rect x="45" y="18" width="30" height="5" className="ambient-snowman__hat-band" />
    <circle cx="53" cy="40" r="2.4" className="ambient-snowman__face" />
    <circle cx="67" cy="40" r="2.4" className="ambient-snowman__face" />
    <path d="M60 43l11 4-11 4z" className="ambient-snowman__nose" />
    <path
      d="M53 48c3 3 11 3 14 0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      className="ambient-snowman__face"
    />
    <circle cx="45" cy="46" r="3" className="ambient-snowman__cheek" />
    <circle cx="75" cy="46" r="3" className="ambient-snowman__cheek" />
    <circle cx="60" cy="79" r="2.8" className="ambient-snowman__button" />
    <circle cx="60" cy="96" r="3" className="ambient-snowman__button" />
    <circle cx="60" cy="114" r="3.2" className="ambient-snowman__button" />
  </svg>
);

const BlossomFlower = ({ x, y, scale }: { x: number; y: number; scale: number }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    {BLOSSOM_PETALS.map((angle, index) => (
      <ellipse
        key={angle}
        cx="0"
        cy="-12"
        rx="6.4"
        ry="12"
        transform={`rotate(${angle})`}
        className={index % 2 === 0 ? "ambient-spring__petal" : "ambient-spring__petal-light"}
      />
    ))}
    <circle r="5.6" className="ambient-spring__center" />
  </g>
);

const SpringArtwork = () => (
  <svg
    className="ambient-vignette ambient-vignette--spring"
    viewBox="0 0 120 150"
    focusable="false"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="138" rx="42" ry="6" className="ambient-spring__shadow" />
    <g className="ambient-spring__stem">
      <path d="M60 140C60 112 58 84 62 56" />
      <path d="M60 130C48 118 36 108 26 94" />
      <path d="M62 126C76 112 88 100 98 84" />
      <path d="M62 118c-8-4-14-10-18-16" />
    </g>
    <g className="ambient-spring__leaf">
      <ellipse cx="47" cy="126" rx="13" ry="6" transform="rotate(-32 47 126)" />
      <ellipse cx="79" cy="122" rx="13" ry="6" transform="rotate(28 79 122)" />
      <ellipse cx="78" cy="104" rx="11" ry="5" transform="rotate(34 78 104)" />
      <ellipse cx="48" cy="100" rx="11" ry="5" transform="rotate(-34 48 100)" />
    </g>
    <BlossomFlower x={62} y={48} scale={1} />
    <BlossomFlower x={25} y={89} scale={0.66} />
    <BlossomFlower x={99} y={80} scale={0.64} />
    <g className="ambient-spring__butterfly" transform="translate(26 34)">
      <ellipse
        cx="-8"
        cy="-3"
        rx="8"
        ry="10"
        transform="rotate(-25 -8 -3)"
        className="ambient-spring__wing"
      />
      <ellipse
        cx="8"
        cy="-3"
        rx="8"
        ry="10"
        transform="rotate(25 8 -3)"
        className="ambient-spring__wing"
      />
      <ellipse
        cx="-6"
        cy="7"
        rx="5.2"
        ry="6.2"
        transform="rotate(-20 -6 7)"
        className="ambient-spring__wing-light"
      />
      <ellipse
        cx="6"
        cy="7"
        rx="5.2"
        ry="6.2"
        transform="rotate(20 6 7)"
        className="ambient-spring__wing-light"
      />
      <path d="M0 -7v16" className="ambient-spring__body" />
    </g>
  </svg>
);

const Sunflower = ({ x, y, scale }: { x: number; y: number; scale: number }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    {SUNFLOWER_PETALS.map((angle) => (
      <ellipse
        key={angle}
        cx="0"
        cy="-20"
        rx="5.4"
        ry="12"
        transform={`rotate(${angle})`}
        className="ambient-summer__petal"
      />
    ))}
    <circle r="10.5" className="ambient-summer__center" />
    <circle r="6" className="ambient-summer__center-inner" />
  </g>
);

const SummerArtwork = () => (
  <svg
    className="ambient-vignette ambient-vignette--summer"
    viewBox="0 0 120 150"
    focusable="false"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="138" rx="42" ry="6" className="ambient-summer__shadow" />
    <g className="ambient-summer__stem">
      <path d="M55 140C55 112 53 90 52 66" />
      <path d="M91 140C91 120 93 104 96 86" />
      <path d="M35 140c1-12 3-22 6-30" />
    </g>
    <g className="ambient-summer__leaf">
      <ellipse cx="43" cy="118" rx="13" ry="6" transform="rotate(-30 43 118)" />
      <ellipse cx="70" cy="108" rx="13" ry="6" transform="rotate(28 70 108)" />
      <ellipse cx="81" cy="128" rx="11" ry="5" transform="rotate(30 81 128)" />
    </g>
    <Sunflower x={52} y={57} scale={1} />
    <Sunflower x={96} y={80} scale={0.64} />
    <g className="ambient-summer__bud">
      <circle cx="37" cy="106" r="6.5" />
      <circle cx="37" cy="106" r="2.6" className="ambient-summer__center-inner" />
    </g>
    <g className="ambient-summer__glow">
      <circle cx="18" cy="46" r="3" />
      <circle cx="106" cy="38" r="2.4" />
      <circle cx="78" cy="28" r="2.8" />
      <circle cx="28" cy="70" r="2.2" />
    </g>
  </svg>
);

const AutumnArtwork = () => (
  <svg
    className="ambient-vignette ambient-vignette--autumn"
    viewBox="0 0 120 150"
    focusable="false"
    aria-hidden="true"
  >
    <ellipse cx="60" cy="138" rx="44" ry="7" className="ambient-autumn__shadow" />
    <path
      d="M14 126c9-11 20-11 27-2-8 9-19 10-27 2zM90 132c8-9 18-9 24-2-7 8-16 9-24 2z"
      className="ambient-autumn__leaf"
    />
    <path d="M64 84c-2-10 0-19 8-26l7 4c-8 9-9 15-7 23z" className="ambient-autumn__stem" />
    <path d="M73 65c9-7 17-3 20 4-9 2-15 0-20-4z" className="ambient-autumn__leaf" />
    <path d="M62 64c-6-8-15-9-21-5 5 7 13 9 21 5z" className="ambient-autumn__leaf" />
    <ellipse cx="42" cy="112" rx="22" ry="28" className="ambient-autumn__pumpkin-side" />
    <ellipse cx="80" cy="112" rx="22" ry="28" className="ambient-autumn__pumpkin-side" />
    <ellipse cx="61" cy="112" rx="25" ry="31" className="ambient-autumn__pumpkin-body" />
    <path
      d="M49 85c-7 15-7 39 0 54M73 85c7 15 7 39 0 54M61 81v62"
      className="ambient-autumn__pumpkin-rib"
    />
    <path d="M47 102c3-8 8-13 14-15" className="ambient-autumn__pumpkin-highlight" />
  </svg>
);

const SeasonBank = ({ season }: { season: Season }) => (
  <svg
    className={`ambient-ground-bank ambient-ground-bank--${season}`}
    viewBox="0 0 1200 80"
    preserveAspectRatio="none"
    focusable="false"
    aria-hidden="true"
  >
    <path
      className="ambient-ground-bank__shade"
      d="M0 80V38C88 24 184 22 272 38C356 53 438 28 540 24C650 20 730 48 844 38C952 28 1038 12 1132 24C1172 29 1190 34 1200 36V80Z"
    />
    <path
      className="ambient-ground-bank__base"
      d="M0 80V50C96 40 178 36 268 48C360 62 438 42 546 40C652 38 728 62 840 52C948 42 1034 30 1130 40C1168 44 1188 48 1200 50V80Z"
    />
    <path
      className="ambient-ground-bank__edge"
      d="M0 50C96 40 178 36 268 48C360 62 438 42 546 40C652 38 728 62 840 52C948 42 1034 30 1130 40C1168 44 1188 48 1200 50"
    />
  </svg>
);

/** Seasonal ground layer: accumulates locally over time and reveals a small vignette when full. */
const VIGNETTE_POSITIONS = [
  "clamp(10px, 2.6vw, 46px)",
  "calc(100% - clamp(10px, 2.6vw, 46px) - clamp(48px, 5.8vw, 78px))",
  "calc(50% - clamp(24px, 2.9vw, 39px))",
  "calc(32% - clamp(24px, 2.9vw, 39px))",
] as const;

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "option",
  "label",
  "summary",
  "[role='button']",
  "[role='link']",
  "[role='menuitem']",
  "[role='switch']",
  "[role='tab']",
  "[role='checkbox']",
  "[role='radio']",
  "[contenteditable='true']",
  "[data-ambient-vignette-interactive='true']",
  "[data-ambient-projectile='true']",
].join(",");

interface ClickEffect {
  id: number;
  kind: Season;
  x: number;
  y: number;
}

type ProjectileKind = "snowball" | "butterfly" | "firefly" | "acorn";

interface ProjectileWaypoint {
  x: number;
  y: number;
  apexX: number;
  apexY: number;
}

interface ProjectileReturnPath {
  fromX: number;
  fromY: number;
  dx: number;
  dy: number;
  midX: number;
  midY: number;
}

interface VignetteProjectile {
  id: number;
  kind: ProjectileKind;
  fromX: number;
  fromY: number;
  waypoints: ProjectileWaypoint[];
  returnPath?: ProjectileReturnPath;
}

interface ImpactBurst {
  id: number;
  kind: Season;
  x: number;
  y: number;
}

const CLICK_FLOWERS = [
  { tone: "rose", x: 58, y: 48, scale: 1 },
  { tone: "gold", x: 30, y: 64, scale: 0.72 },
  { tone: "cream", x: 88, y: 58, scale: 0.8 },
  { tone: "lavender", x: 74, y: 78, scale: 0.58 },
] as const;

const SpringClickArt = () => (
  <svg
    viewBox="0 0 120 120"
    className="ambient-click-art ambient-click-art--spring"
    focusable="false"
    aria-hidden="true"
  >
    {CLICK_FLOWERS.map((flower) => (
      <g
        key={flower.tone}
        transform={`translate(${flower.x} ${flower.y}) scale(${flower.scale})`}
        className={`ambient-click-flower ambient-click-flower--${flower.tone}`}
      >
        <path d="M0 52V18" className="ambient-click-flower__stem" />
        <ellipse
          cx="-8"
          cy="36"
          rx="8"
          ry="3.4"
          transform="rotate(-25 -8 36)"
          className="ambient-click-flower__leaf"
        />
        {BLOSSOM_PETALS.map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-12"
            rx="6.4"
            ry="12"
            transform={`rotate(${angle})`}
            className="ambient-click-flower__petal"
          />
        ))}
        <circle r="5.8" className="ambient-click-flower__center" />
      </g>
    ))}
  </svg>
);

const SummerClickArt = () => (
  <svg
    viewBox="0 0 140 160"
    className="ambient-click-art ambient-click-art--summer"
    focusable="false"
    aria-hidden="true"
  >
    <ellipse cx="70" cy="151" rx="34" ry="5" className="ambient-click-tree__shadow" />
    <path d="M64 150c2-30 3-49 4-74h8c0 25 0 46 2 74z" className="ambient-click-tree__trunk" />
    <path
      d="M70 98c-12-10-22-16-34-19M72 112c12-10 22-16 34-18"
      className="ambient-click-tree__branch"
    />
    <g className="ambient-click-tree__canopy">
      <circle cx="70" cy="56" r="34" />
      <circle cx="42" cy="76" r="25" />
      <circle cx="98" cy="74" r="25" />
      <circle cx="56" cy="84" r="22" className="ambient-click-tree__canopy-light" />
      <circle cx="86" cy="60" r="19" className="ambient-click-tree__canopy-light" />
    </g>
  </svg>
);

const BURST_LEAF_PATH = "M4 12C8 4 17 3 21 8c-1 8-10 12-18 4Z";
const BURST_LEAF_VEIN = "M5 12c5-2 10-4 14-4";

const AutumnClickArt = () => (
  <div className="ambient-click-burst ambient-click-burst--leaves">
    {Array.from({ length: 8 }, (_, index) => (
      <svg
        key={index}
        viewBox="0 0 24 24"
        className={`ambient-burst-item ambient-burst-leaf ambient-burst-item--${index + 1}`}
        focusable="false"
        aria-hidden="true"
      >
        <path d={BURST_LEAF_PATH} className="ambient-burst-leaf__body" />
        <path d={BURST_LEAF_VEIN} className="ambient-burst-leaf__vein" />
      </svg>
    ))}
  </div>
);

const WinterClickArt = () => (
  <div className="ambient-click-burst ambient-click-burst--snow">
    {Array.from({ length: 6 }, (_, index) => (
      <span
        key={index}
        className={`ambient-burst-item ambient-burst-snow ambient-burst-item--${index + 1}`}
      >
        <SnowflakeIcon />
      </span>
    ))}
  </div>
);

const ClickEffectArtwork = ({ effect }: { effect: ClickEffect }) => (
  <div
    className={`ambient-click-effect ambient-click-effect--${effect.kind}`}
    data-season-click-effect={effect.kind}
    style={{ left: `${effect.x}px`, top: `${effect.y}px` }}
  >
    {effect.kind === "spring" && <SpringClickArt />}
    {effect.kind === "summer" && <SummerClickArt />}
    {effect.kind === "autumn" && <AutumnClickArt />}
    {effect.kind === "winter" && <WinterClickArt />}
  </div>
);

const VIGNETTE_PROJECTILE_KINDS: Record<Season, ProjectileKind> = {
  winter: "snowball",
  spring: "butterfly",
  summer: "firefly",
  autumn: "acorn",
};

const PROJECTILE_TRAVEL_MS = 950;
const PROJECTILE_HOLD_MS = 500;
const PROJECTILE_HOP_MS = PROJECTILE_TRAVEL_MS + PROJECTILE_HOLD_MS;
const PROJECTILE_TOTAL_MS = PROJECTILE_HOP_MS * 3;
const PROJECTILE_RETURN_MS = 900;
const VIGNETTE_HIT_MS = 540;
const RELOCATE_MS = 720;

const ButterflyProjectileArt = () => (
  <svg viewBox="0 0 28 24" className="ambient-projectile-art" focusable="false" aria-hidden="true">
    <ellipse
      cx="7"
      cy="9"
      rx="6"
      ry="7"
      transform="rotate(-15 7 9)"
      className="ambient-projectile-butterfly__wing"
    />
    <ellipse
      cx="21"
      cy="9"
      rx="6"
      ry="7"
      transform="rotate(15 21 9)"
      className="ambient-projectile-butterfly__wing"
    />
    <ellipse
      cx="8"
      cy="16"
      rx="4"
      ry="4.5"
      className="ambient-projectile-butterfly__wing ambient-projectile-butterfly__wing--inner"
    />
    <ellipse
      cx="20"
      cy="16"
      rx="4"
      ry="4.5"
      className="ambient-projectile-butterfly__wing ambient-projectile-butterfly__wing--inner"
    />
    <path d="M14 6v13" className="ambient-projectile-butterfly__body" />
  </svg>
);

const AcornProjectileArt = () => (
  <svg viewBox="0 0 24 30" className="ambient-projectile-art" focusable="false" aria-hidden="true">
    <ellipse cx="12" cy="18" rx="8" ry="10" className="ambient-projectile-acorn__nut" />
    <path d="M3 13c1-6 17-6 18 0-4 2-14 2-18 0z" className="ambient-projectile-acorn__cap" />
    <path d="M12 7c0-2 1-4 3-5" className="ambient-projectile-acorn__stem" />
  </svg>
);

const ProjectileArtwork = ({ kind }: { kind: ProjectileKind }) => {
  if (kind === "butterfly") return <ButterflyProjectileArt />;
  if (kind === "acorn") return <AcornProjectileArt />;
  return null;
};

/** Seasonal ground, accumulation timer, click reactions, and clickable seasonal vignettes. */
const SeasonalPlayground = ({ season, phase }: { season: Season; phase: DayPhase }) => {
  const [level, setLevel] = useState(0);
  const [vignetteIndex, setVignetteIndex] = useState(0);
  const [launching, setLaunching] = useState(false);
  const [relocating, setRelocating] = useState(false);
  const [vignetteHit, setVignetteHit] = useState(false);
  const [clickEffects, setClickEffects] = useState<ClickEffect[]>([]);
  const [projectiles, setProjectiles] = useState<VignetteProjectile[]>([]);
  const [impacts, setImpacts] = useState<ImpactBurst[]>([]);
  const idRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const vignetteBusyRef = useRef(false);
  const launchTokenRef = useRef(0);
  const vignetteRef = useRef<HTMLDivElement>(null);

  const schedule = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((item) => item !== timer);
      callback();
    }, delay);
    timersRef.current.push(timer);
  }, []);

  useEffect(
    () => () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
    },
    [],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLevel((current) => Math.min(100, current + 1));
    }, SNOW_ACCUMULATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      const x = Math.min(window.innerWidth - 36, Math.max(36, event.clientX));
      const y = Math.min(window.innerHeight - 24, Math.max(36, event.clientY));
      const id = ++idRef.current;
      setClickEffects((current) => [...current.slice(-7), { id, kind: season, x, y }]);
      schedule(
        () => setClickEffects((current) => current.filter((effect) => effect.id !== id)),
        season === "summer" ? 3200 : 2500,
      );
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [schedule, season]);

  const handleVignetteClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (vignetteBusyRef.current) return;
    vignetteBusyRef.current = true;
    const token = ++launchTokenRef.current;
    const kind = VIGNETTE_PROJECTILE_KINDS[season];
    const rect = event.currentTarget.getBoundingClientRect();
    const startX = rect.left + rect.width * 0.55;
    const startY = rect.top + rect.height * 0.45;
    const direction = rect.left + rect.width / 2 > window.innerWidth / 2 ? -1 : 1;
    const waypoints: ProjectileWaypoint[] = [];
    let previousX = startX;
    let previousY = startY;
    for (let index = 0; index < 3; index += 1) {
      const forward = (index === 0 ? 140 : index === 1 ? 260 : 370) + Math.random() * 100;
      const x = Math.min(
        window.innerWidth - 46,
        Math.max(46, startX + direction * forward + (Math.random() - 0.5) * 96),
      );
      const lift =
        index === 0
          ? 130 + Math.random() * 90
          : index === 1
            ? 95 + Math.random() * 90
            : 35 + Math.random() * 80;
      const y = Math.min(
        window.innerHeight - 96,
        Math.max(84, previousY - lift + (Math.random() - 0.5) * 60),
      );
      const apexX = (previousX + x) / 2;
      const apexY = Math.max(48, Math.min(previousY, y) - (54 + Math.random() * 44));
      waypoints.push({ x, y, apexX, apexY });
      previousX = x;
      previousY = y;
    }
    const projectile: VignetteProjectile = {
      id: ++idRef.current,
      kind,
      fromX: startX,
      fromY: startY,
      waypoints,
    };
    setProjectiles([projectile]);
    setLaunching(true);
    schedule(() => {
      if (launchTokenRef.current !== token) return;
      setLaunching(false);
    }, 560);
    for (let index = 0; index < waypoints.length; index += 1) {
      const waypoint = waypoints[index];
      if (!waypoint) continue;
      schedule(
        () => {
          if (launchTokenRef.current !== token) return;
          const impact: ImpactBurst = {
            id: ++idRef.current,
            kind: season,
            x: waypoint.x,
            y: waypoint.y,
          };
          setImpacts((current) => [...current.slice(-6), impact]);
          schedule(
            () => setImpacts((current) => current.filter((item) => item.id !== impact.id)),
            620,
          );
        },
        PROJECTILE_TRAVEL_MS + index * PROJECTILE_HOP_MS,
      );
    }
    schedule(() => {
      if (launchTokenRef.current !== token) return;
      setProjectiles((current) => current.filter((item) => item.id !== projectile.id));
    }, PROJECTILE_TOTAL_MS + 80);
    schedule(() => {
      if (launchTokenRef.current !== token) return;
      setVignetteIndex((index) => (index + 1) % VIGNETTE_POSITIONS.length);
      setRelocating(true);
      schedule(() => setRelocating(false), RELOCATE_MS);
      vignetteBusyRef.current = false;
    }, PROJECTILE_TOTAL_MS + 60);
  };

  const handleProjectileClick = (
    event: ReactMouseEvent<HTMLSpanElement>,
    projectile: VignetteProjectile,
  ) => {
    event.stopPropagation();
    if (projectile.returnPath) return;
    const vignette = vignetteRef.current;
    if (!vignette) return;
    const projectileRect = event.currentTarget.getBoundingClientRect();
    const vignetteRect = vignette.getBoundingClientRect();
    const fromX = projectileRect.left + projectileRect.width / 2;
    const fromY = projectileRect.top + projectileRect.height / 2;
    const targetX = vignetteRect.left + vignetteRect.width * 0.5;
    const targetY = vignetteRect.top + vignetteRect.height * 0.48;
    const dx = targetX - fromX;
    const dy = targetY - fromY;
    const returnToken = ++launchTokenRef.current;
    setLaunching(false);
    setProjectiles([
      {
        ...projectile,
        returnPath: {
          fromX,
          fromY,
          dx,
          dy,
          midX: dx * 0.5,
          midY: dy * 0.5 - 72,
        },
      },
    ]);
    schedule(() => {
      if (launchTokenRef.current !== returnToken) return;
      setProjectiles([]);
      const impact: ImpactBurst = {
        id: ++idRef.current,
        kind: season,
        x: targetX,
        y: targetY,
      };
      setImpacts((current) => [...current.slice(-6), impact]);
      schedule(() => setImpacts((current) => current.filter((item) => item.id !== impact.id)), 620);
      setVignetteHit(true);
      schedule(() => {
        if (launchTokenRef.current !== returnToken) return;
        setVignetteHit(false);
        setVignetteIndex((index) => (index + 1) % VIGNETTE_POSITIONS.length);
        setRelocating(true);
        schedule(() => setRelocating(false), RELOCATE_MS);
        schedule(() => {
          if (launchTokenRef.current !== returnToken) return;
          vignetteBusyRef.current = false;
        }, RELOCATE_MS);
      }, VIGNETTE_HIT_MS);
    }, PROJECTILE_RETURN_MS);
  };

  if (level <= 0) return null;

  const height = getSeasonalAccumulationHeight(season, level);
  const showVignette = level >= SNOWMAN_ACCUMULATION_THRESHOLD;
  const groundStyle: ParticleStyle = { "--ground-height": `${height}px` };
  const defaultVignetteEnd = VIGNETTE_POSITIONS[0] ?? "0px";
  const vignetteStyle: ParticleStyle = {
    "--vignette-end": VIGNETTE_POSITIONS[vignetteIndex] ?? defaultVignetteEnd,
  };
  const isSnowman = season === "winter";

  return (
    <>
      <div
        aria-hidden="true"
        data-ambient-ground="true"
        data-ground-season={season}
        data-ground-phase={phase}
        data-accumulation-level={String(level)}
        data-ambient-snow-ground={isSnowman ? "true" : undefined}
        data-snow-level={isSnowman ? String(level) : undefined}
        className={`ambient-ground ambient-ground--${season}`}
        style={groundStyle}
      >
        <SeasonBank season={season} />
        {showVignette && (
          <div
            className={[
              "ambient-season-vignette",
              `ambient-season-vignette--${season}`,
              "ambient-season-vignette--interactive",
              relocating ? "ambient-season-vignette--moving" : "",
              vignetteHit ? "ambient-season-vignette--hit" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            ref={vignetteRef}
            data-ambient-season-vignette={season}
            data-ambient-snowman={isSnowman ? "true" : undefined}
            data-ambient-vignette-interactive="true"
            data-vignette-index={String(vignetteIndex)}
            data-vignette-relocating={relocating ? "true" : undefined}
            data-vignette-throwing={launching ? "true" : undefined}
            data-vignette-hit={vignetteHit ? "true" : undefined}
            style={vignetteStyle}
            onClick={handleVignetteClick}
          >
            {season === "winter" && <SnowmanArtwork />}
            {season === "spring" && <SpringArtwork />}
            {season === "summer" && <SummerArtwork />}
            {season === "autumn" && <AutumnArtwork />}
          </div>
        )}
      </div>

      <div
        aria-hidden="true"
        className="ambient-interaction-layer"
        data-ambient-interactions="true"
      >
        {clickEffects.map((effect) => (
          <ClickEffectArtwork key={effect.id} effect={effect} />
        ))}
        {projectiles.map((projectile) => {
          const returning = projectile.returnPath;
          const style: ParticleStyle = returning
            ? {
                "--from-x": `${returning.fromX}px`,
                "--from-y": `${returning.fromY}px`,
                "--r-mid-x": `${returning.midX}px`,
                "--r-mid-y": `${returning.midY}px`,
                "--r-dx": `${returning.dx}px`,
                "--r-dy": `${returning.dy}px`,
              }
            : {
                "--from-x": `${projectile.fromX}px`,
                "--from-y": `${projectile.fromY}px`,
              };
          if (!returning) {
            projectile.waypoints.forEach((waypoint, index) => {
              const leg = index + 1;
              style[`--p${leg}-x`] = `${(waypoint.x - projectile.fromX).toFixed(1)}px`;
              style[`--p${leg}-y`] = `${(waypoint.y - projectile.fromY).toFixed(1)}px`;
              style[`--a${leg}-x`] = `${(waypoint.apexX - projectile.fromX).toFixed(1)}px`;
              style[`--a${leg}-y`] = `${(waypoint.apexY - projectile.fromY).toFixed(1)}px`;
            });
          }
          return (
            <span
              key={projectile.id}
              className={`ambient-projectile ambient-projectile--${projectile.kind}${returning ? " ambient-projectile--returning" : ""}`}
              data-ambient-projectile="true"
              data-projectile-kind={projectile.kind}
              data-projectile-legs={String(projectile.waypoints.length)}
              data-projectile-returning={returning ? "true" : undefined}
              data-ambient-snowball={projectile.kind === "snowball" ? "true" : undefined}
              style={style}
              onClick={(event) => handleProjectileClick(event, projectile)}
            >
              <ProjectileArtwork kind={projectile.kind} />
            </span>
          );
        })}
        {impacts.map((impact) => (
          <span
            key={impact.id}
            className={`ambient-impact ambient-impact--${impact.kind}`}
            data-ambient-impact={impact.kind}
            data-ambient-snow-puff={impact.kind === "winter" ? "true" : undefined}
            style={{ left: `${impact.x}px`, top: `${impact.y}px` }}
          />
        ))}
      </div>
    </>
  );
};

/**
 * Decorative seasonal layer rendered over the page background. It is presentational
 * and pointer-transparent (except the clickable seasonal vignettes), and fully unmounted
 * when motion is off or reduced motion is preferred.
 */
export const AmbientBackground = () => {
  const { enabled, season, phase, hemisphere } = useAmbientMotion();
  const particles = useMemo(
    () => (season && phase ? buildParticles(season, phase) : []),
    [season, phase],
  );

  if (!enabled || !season || !phase || particles.length === 0) return null;

  return (
    <>
      <div
        aria-hidden="true"
        data-ambient-layer="true"
        data-season={season}
        data-phase={phase}
        data-hemisphere={hemisphere ?? "northern"}
        className="ambient-layer"
      >
        {particles.map((particle) => (
          <span
            key={particle.key}
            className={`ambient-particle ambient-particle--${particle.kind}`}
            style={particle.style}
          >
            {particle.kind === "snow" && <SnowflakeIcon />}
          </span>
        ))}
      </div>
      <SeasonalPlayground key={season} season={season} phase={phase} />
    </>
  );
};
