import {starColour} from './data';
import type {Planet, SolarPlanet} from './data';

/** One arrangement of the sky. Every number is eased toward, so any scene can follow any other. */
export type Scene = {
  /** 0 is planets in orbit, 1 is unrolled into distance against mass. */
  unroll: number;
  /** Orbit range on screen, log10 AU. */
  near: number; far: number;
  /** Mass range on screen, log10 Earth masses. */
  light: number; heavy: number;
  /** 1 looks straight down on the orbits, lower leans the disc back. */
  lean: number;
  method: number | null;
  earthBox: number;
};

type Dot = {
  planet: Planet; logOrbit: number; logMass: number; hasMass: boolean; twin: boolean;
  angle: number; speed: number; size: number; sprite: number; alpha: number; born: number; x: number; y: number;
};

const FONT = '"Archivo Variable", sans-serif';
const INK = '246, 239, 230';
const BINS = 24;
const HOT = 9500;
const COLD = 2600;
const LOG2 = Math.log10(2);
const ease = (from: number, to: number, rate: number) => from + (to - from) * rate;

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100000) / 100000;
}

function makeSprite([r, g, b]: readonly number[]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const c = canvas.getContext('2d')!;
  const fill = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  fill.addColorStop(0, `rgb(${r},${g},${b})`);
  fill.addColorStop(0.72, `rgb(${r},${g},${b})`);
  fill.addColorStop(1, `rgba(${r},${g},${b},0)`);
  c.fillStyle = fill;
  c.fillRect(0, 0, 32, 32);
  return canvas;
}

export class Sky {
  year = 3000;
  onHover: (planet: Planet | null, x: number, y: number) => void = () => {};
  private c: CanvasRenderingContext2D;
  private dots: Dot[];
  private sprites: HTMLCanvasElement[];
  private now: Scene;
  private goal: Scene;
  private frame = 0;
  private last = 0;
  private time = 0;
  private w = 0;
  private h = 0;
  private pointer: {x: number; y: number} | null = null;
  private hovered: Dot | null = null;

  private canvas: HTMLCanvasElement;
  private solar: SolarPlanet[];
  private isStill: boolean;

  constructor(canvas: HTMLCanvasElement, planets: Planet[], solar: SolarPlanet[], first: Scene, isStill: boolean) {
    this.canvas = canvas;
    this.solar = solar;
    this.isStill = isStill;
    this.c = canvas.getContext('2d')!;
    this.now = {...first};
    this.goal = first;
    this.sprites = Array.from({length: BINS}, (_, i) => makeSprite(starColour(COLD + ((HOT - COLD) * i) / (BINS - 1))));
    this.sprites.push(makeSprite([128, 120, 112]), makeSprite([255, 176, 102]));
    this.dots = planets.map(planet => {
      const [name, , , orbit, mass, radius, heat] = planet;
      const logOrbit = Math.log10(orbit);
      const bin = heat === null ? BINS : Math.round(((Math.min(HOT, Math.max(COLD, heat)) - COLD) / (HOT - COLD)) * (BINS - 1));
      return {
        planet, logOrbit, hasMass: mass !== null, logMass: mass === null ? hash(`${name}m`) * 2 : Math.log10(mass),
        twin: mass !== null && Math.abs(logOrbit) <= LOG2 && Math.abs(Math.log10(mass)) <= LOG2,
        angle: hash(name) * Math.PI * 2, speed: 0.05 * orbit ** -0.35,
        size: 0.9 + Math.sqrt(Math.min(radius ?? 4, 18)) * 0.42, sprite: bin, alpha: 0, born: 0, x: -99, y: -99,
      };
    });
  }

  goTo(scene: Scene) {
    this.goal = scene;
    if (this.isStill) this.now = {...scene};
    if (this.isStill) this.draw(1);
  }

  setYear(year: number) {
    this.year = year;
    if (this.isStill) this.draw(1);
  }

  resize(width: number, height: number) {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    [this.w, this.h] = [width, height];
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.c.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.draw(this.isStill ? 1 : 0);
  }

  point(at: {x: number; y: number} | null) {
    this.pointer = at;
    if (this.isStill) this.draw(1);
  }

  start() {
    if (this.isStill || this.frame) return;
    this.last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.time += dt;
      this.draw(1 - Math.exp(-dt * 3.2));
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private draw(rate: number) {
    const {c, w, h, now, goal} = this;
    if (!w || !h) return;
    const isNarrow = w < 940;
    for (const key of ['unroll', 'near', 'far', 'light', 'heavy', 'lean', 'earthBox'] as const) now[key] = ease(now[key], goal[key], rate);
    now.method = goal.method;

    // The stage: text sits left on wide screens and below on narrow ones.
    const cx = isNarrow ? w * 0.5 : w * (w < 1280 ? 0.7 : 0.64);
    // Dots passing behind the text are dimmed so it stays readable.
    const textEdge = isNarrow ? 0 : Math.min(96, w * 0.05) + 430;
    const cy = isNarrow ? h * 0.25 : h * 0.5;
    const reach = isNarrow ? Math.min(w * 0.7, h * 0.46) : Math.max(h * 0.78, w * 0.46);
    const core = isNarrow ? 12 : 24;
    const plot = isNarrow ? {l: 46, r: w - 16, t: 72, b: h * 0.5} : {l: Math.max(w * 0.42, textEdge + 100), r: w - 48, t: 88, b: h - 92};
    const radiusOf = (log: number) => core + ((log - now.near) / (now.far - now.near)) * (reach - core);
    const plotX = (log: number) => plot.l + ((log - now.near) / (now.far - now.near)) * (plot.r - plot.l);
    const plotY = (log: number) => plot.b - ((log - now.light) / (now.heavy - now.light)) * (plot.b - plot.t);
    const roll = now.unroll * now.unroll * (3 - 2 * now.unroll);

    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    if (roll < 0.98) this.drawOrbits(cx, cy, radiusOf, 1 - roll);
    if (roll > 0.02) this.drawAxes(plot, plotX, plotY, roll, isNarrow);

    c.globalCompositeOperation = 'lighter';
    c.save();
    c.beginPath();
    c.rect(roll * (plot.l - 2), roll * (plot.t - 2), w - roll * (w - plot.r + plot.l - 10), h - roll * (h - plot.b + plot.t - 6));
    c.clip();
    let best: Dot | null = null;
    let bestDistance = 16 ** 2;
    const boost = isNarrow ? 0.46 + roll * 0.14 + Math.max(0, w - 400) / 1000 : 1.12 - roll * 0.2;
    for (const d of this.dots) {
      const isBorn = d.planet[2] <= this.year;
      d.born = this.isStill ? Number(isBorn) : ease(d.born, Number(isBorn), Math.min(1, rate * 1.2));
      const isOn = now.method === null || d.planet[1] === now.method;
      let aim = isOn ? (now.method === null ? (w < 600 ? 0.42 : 0.56) : 0.68) : 0.06;
      if (goal.unroll === 1 && !d.hasMass) aim = 0;
      if (goal.earthBox === 1) aim = d.twin ? 1 : aim * 0.5;
      d.alpha = ease(d.alpha, aim, this.isStill ? 1 : Math.min(1, rate * 1.4));
      const a = d.angle + this.time * d.speed;
      const r = radiusOf(d.logOrbit);
      const ox = cx + Math.cos(a) * r;
      const oy = cy + Math.sin(a) * r * now.lean;
      // Planets with no measured mass fall out of the picture as the sky unrolls.
      const px = plotX(d.logOrbit);
      const py = d.hasMass ? plotY(d.logMass) : plotY(d.logMass) + roll * h * 0.5;
      d.x = ox + (px - ox) * roll;
      d.y = oy + (py - oy) * roll;
      const outside = (1 - roll) * Math.max(0, Math.min(1, (now.near - d.logOrbit) * 4));
      let shade = 1;
      if (isNarrow && d.y > h * 0.52) shade = 0.3;
      else if (!isNarrow && d.x < textEdge + 60 && Math.abs(d.y - h / 2) < h * 0.38) shade = Math.max(0.22, (d.x - textEdge) / 60);
      const alpha = d.alpha * Math.min(1, d.born * 2.5) * (1 - outside) * shade;
      if (alpha < 0.01 || d.x < -20 || d.x > w + 20 || d.y < -20 || d.y > h + 20) continue;
      const flash = 1 + (isBorn ? (1 - d.born) * 3 : 0);
      const size = (d.twin && goal.earthBox === 1 ? 7 : d.size * (isOn ? 1 : 0.8)) * boost * flash;
      c.globalAlpha = alpha;
      c.drawImage(this.sprites[d.twin && goal.earthBox === 1 ? BINS + 1 : d.sprite], d.x - size, d.y - size, size * 2, size * 2);
      if (this.pointer && d.alpha > 0.3) {
        const gap = (d.x - this.pointer.x) ** 2 + (d.y - this.pointer.y) ** 2;
        if (gap < bestDistance) [best, bestDistance] = [d, gap];
      }
    }
    c.restore();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this.drawOurs(cx, cy, radiusOf, plotX, plotY, roll, isNarrow, plot);

    if (best) {
      c.strokeStyle = `rgb(${INK})`;
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(best.x, best.y, best.size + 6, 0, Math.PI * 2);
      c.stroke();
    }
    if (best || this.hovered) this.onHover(best?.planet ?? null, best?.x ?? 0, best?.y ?? 0);
    this.hovered = best;
  }

  private drawOrbits(cx: number, cy: number, radiusOf: (log: number) => number, alpha: number) {
    const {c, now} = this;
    c.lineWidth = 1;
    for (const p of this.solar) {
      const r = radiusOf(Math.log10(p.orbit));
      if (r < 4) continue;
      c.strokeStyle = `rgba(${INK}, ${0.22 * alpha})`;
      c.beginPath();
      c.ellipse(cx, cy, r, r * now.lean, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = `rgba(255, 236, 208, ${alpha})`;
    c.beginPath();
    c.arc(cx, cy, 5, 0, Math.PI * 2);
    c.fill();
  }

  private drawAxes(
    plot: {l: number; r: number; t: number; b: number}, plotX: (n: number) => number, plotY: (n: number) => number,
    alpha: number, isNarrow: boolean,
  ) {
    const {c, now} = this;
    const wide = now.far - now.near > 3;
    const ticks = wide ? [-2, -1, 0, 1, 2, 3, 4] : [-1, -LOG2, 0, LOG2, 1];
    const masses = now.heavy - now.light > 3 ? [-1, 0, 1, 2, 3, 4] : [-1, -LOG2, 0, LOG2, 1];
    const label = (log: number) => {
      const n = 10 ** log;
      return n >= 1 ? Math.round(n).toLocaleString('en-GB') : String(Number(n.toPrecision(1)));
    };
    c.font = `400 ${isNarrow ? 11 : 13}px ${FONT}`;
    c.lineWidth = 1;
    c.textBaseline = 'middle';
    for (const t of masses) {
      const y = plotY(t);
      if (y < plot.t - 4 || y > plot.b + 4) continue;
      c.strokeStyle = `rgba(${INK}, ${0.1 * alpha})`;
      c.beginPath();
      c.moveTo(plot.l, y);
      c.lineTo(plot.r, y);
      c.stroke();
      c.fillStyle = `rgba(${INK}, ${0.66 * alpha})`;
      c.textAlign = 'right';
      c.fillText(label(t), plot.l - 10, y);
    }
    c.textAlign = 'center';
    for (const t of ticks) {
      const x = plotX(t);
      if (x < plot.l - 4 || x > plot.r + 4) continue;
      c.fillText(label(t), x, plot.b + 18);
    }
    c.fillStyle = `rgba(${INK}, ${0.85 * alpha})`;
    c.textAlign = 'left';
    c.fillText('Mass, Earth is 1', plot.l, plot.t - 20);
    c.textAlign = 'right';
    c.fillText('Distance from star, Earth is 1', plot.r, plot.b + (isNarrow ? 36 : 42));
  }

  private drawOurs(
    cx: number, cy: number, radiusOf: (n: number) => number, plotX: (n: number) => number, plotY: (n: number) => number,
    roll: number, isNarrow: boolean, plot: {l: number; r: number; t: number; b: number},
  ) {
    const {c, now, w, h} = this;
    if (now.earthBox > 0.02) {
      const [x0, x1, y0, y1] = [plotX(-LOG2), plotX(LOG2), plotY(LOG2), plotY(-LOG2)];
      c.strokeStyle = `rgba(${INK}, ${0.8 * now.earthBox})`;
      c.lineWidth = 1;
      c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      c.font = `500 ${isNarrow ? 12 : 15}px ${FONT}`;
      c.textBaseline = 'middle';
      for (const d of this.dots) {
        if (!d.twin) continue;
        c.fillStyle = `rgba(255, 176, 102, ${now.earthBox})`;
        c.textAlign = d.logOrbit < 0 ? 'right' : 'left';
        c.fillText(w < 1280 ? d.planet[0].slice(5, 18) : d.planet[0], d.logOrbit < 0 ? x0 - 10 : x1 + 10, d.y);
      }
    }
    const isWide = now.far - now.near < 3.4;
    c.font = `500 ${isNarrow ? 12 : 14}px ${FONT}`;
    c.textBaseline = 'middle';
    this.solar.forEach((p, i) => {
      const log = Math.log10(p.orbit);
      const a = 0.35 + i * 1.94 + this.time * 0.05 * p.orbit ** -0.35;
      const r = radiusOf(log);
      const ox = cx + Math.cos(a) * r;
      const oy = cy + Math.sin(a) * r * now.lean;
      const x = ox + (plotX(log) - ox) * roll;
      const y = oy + (plotY(Math.log10(p.mass)) - oy) * roll;
      if (x < 4 || x > w - 4 || y < 4 || y > h - 4 || (roll < 0.5 && r < 8)) return;
      if (roll > 0.9 && (x > plot.r + 4 || x < plot.l || y < plot.t || y > plot.b)) return;
      if (!isNarrow && roll < 0.5 && x < w * 0.41 && Math.abs(y - h / 2) < h * 0.36) return;
      c.fillStyle = '#0c0a09';
      c.strokeStyle = `rgb(${INK})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, isNarrow ? 4 : 5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      const isCrowded = isNarrow && !isWide && !['Earth', 'Jupiter', 'Neptune'].includes(p.name);
      if (isCrowded) return;
      const flip = x > w - 80 || (roll > 0.5 && (p.name === 'Venus' || p.name === 'Uranus'));
      c.textAlign = flip ? 'right' : 'left';
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(12, 10, 9, 0.85)';
      c.strokeText(p.name, x + (flip ? -11 : 11), y);
      c.fillStyle = `rgb(${INK})`;
      c.fillText(p.name, x + (flip ? -11 : 11), y);
    });
  }
}
