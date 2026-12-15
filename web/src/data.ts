export type Planet = [
  name: string, method: number, year: number, orbit: number, mass: number | null, radius: number | null, heat: number | null,
];
export type SolarPlanet = {name: string; orbit: number; mass: number; similar: number; transitOneIn: number};
export type Results = {
  counts: {
    kept: number; controversial: number; massEstimated: number; massMinimum: number; plotted: number; withOrbit: number;
    wobbleNearEarth: number; wobbleGiantShare: number; transitShare: number; transitUnder100d: number; others: number;
  };
  methods: {method: string; planets: number}[];
  bins: {from: number; to: number; seen: number; implied: number; each: number}[];
  solar: SolarPlanet[];
  planets: Planet[];
  retrieved: string;
};

export const METHODS = ['Transit', 'Radial velocity', 'Microlensing', 'Direct imaging', 'Other methods'];
export const whole = (n: number) => Math.round(n).toLocaleString('en-GB');
export const short = (n: number) => (n >= 10 ? whole(n) : String(Number(n.toPrecision(2))));

/** Approximate colour of starlight by temperature in kelvin, deepened a little so cool stars read as orange. */
const HEAT: [number, [number, number, number]][] = [
  [2600, [255, 112, 48]], [3600, [255, 150, 82]], [4600, [255, 190, 128]], [5400, [255, 222, 178]],
  [6000, [255, 243, 226]], [7000, [226, 234, 255]], [9500, [166, 196, 255]],
];
export function starColour(kelvin: number) {
  if (kelvin <= HEAT[0][0]) return HEAT[0][1];
  for (let i = 1; i < HEAT.length; i++) {
    const [t1, c1] = HEAT[i];
    if (kelvin <= t1) {
      const [t0, c0] = HEAT[i - 1];
      const k = (kelvin - t0) / (t1 - t0);
      return c0.map((v, j) => Math.round(v + (c1[j] - v) * k)) as [number, number, number];
    }
  }
  return HEAT[HEAT.length - 1][1];
}
