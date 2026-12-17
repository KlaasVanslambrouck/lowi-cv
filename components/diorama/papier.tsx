import { r2, u } from "./maat";

// Gedeelde papieren onderdelen en het palet van het schetsboek.
// Uitknipsels houden hun eigen kleur in beide thema's (het is papier); de
// nacht dimt ze licht via --d-svg-filter (Diorama.module.css).

export const INKT = "#1d3f4e";

export const PALET = {
  papier: "#f4ecda",
  kaart: "#faf4e6",
  inkt: INKT,
  teal: "#256f7b",
  oranjerood: "#c9461f",
  fluo: "#f0b233",
  groen: "#5f9a6e",
  koraal: "#e08e79",
  postblauw: "#5b7fb8",
  hout: "#a77b52",
  houtDonker: "#7d5838",
  rule: "#cdbb94",
} as const;

const VLAG_KLEUREN = [PALET.oranjerood, PALET.teal, PALET.fluo, PALET.groen, PALET.koraal, PALET.postblauw];

/**
 * Papieren vlaggenlijn met één letter per vlag, zoals de gebreide slinger op
 * de kerstpagina. Hangt gecentreerd op hoogte y boven de vloer, diepte z.
 * Decoratief: de tekst staat ook als echte kop in de pagina.
 */
export function Slinger({ tekst, breedte, y, z }: { tekst: string; breedte: number; y: number; z: number }) {
  const letters = [...tekst];
  const vb = 100 * letters.length + 60;
  const hang = (x: number) => r2(10 + 18 * (1 - ((x - vb / 2) / (vb / 2)) ** 2));
  const hoogte = breedte * (70 / vb);
  return (
    <div style={{ width: u(breedte), height: u(hoogte), transform: `translate3d(${u(-breedte / 2)}, ${u(-y)}, ${u(z)})` }}>
      <svg viewBox={`0 0 ${vb} 70`} style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }} aria-hidden="true">
        <path d={`M0 10 Q${vb / 2} 46 ${vb} 10`} fill="none" stroke="#8a6a4a" strokeWidth="1.6" />
        {letters.map((letter, i) => {
          const x = 30 + 50 + i * 100;
          const top = hang(x);
          return (
            <g key={i}>
              <path d={`M${x - 34} ${top - 2} L${x + 34} ${top + 2} L${x} ${top + 66} Z`} fill={VLAG_KLEUREN[i % VLAG_KLEUREN.length]} stroke={INKT} strokeWidth="1.5" strokeLinejoin="round" />
              <text
                x={x}
                y={top + 34}
                textAnchor="middle"
                fill={i % VLAG_KLEUREN.length === 2 ? INKT : PALET.papier}
                style={{ fontFamily: "var(--font-display), Georgia, serif", fontSize: 34 }}
              >
                {letter}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
