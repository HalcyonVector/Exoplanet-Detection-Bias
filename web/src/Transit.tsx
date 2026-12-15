import {useEffect, useMemo, useRef, useState} from 'react';
import type {PointerEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {Slider} from '@astryxdesign/core/Slider';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {whole} from './data';
import type {Results} from './data';

const SUN_IN_AU = 0.00465047;
const SUN_IN_EARTHS = 109.1;
const LIMB = 0.6;
const MAX_TILT = 8;
const VIEWERS = 1000;
/** Orbit in AU and radius in Earths. The first is a typical hot Jupiter; the rest are ours. */
const PLANETS = [
  {id: 'hot', label: 'Hot Jupiter', name: 'A hot Jupiter', orbit: 0.05, radius: 11.2},
  {id: 'mercury', label: 'Mercury', name: 'Mercury', orbit: 0.387, radius: 0.383},
  {id: 'earth', label: 'Earth', name: 'Earth', orbit: 1, radius: 1},
  {id: 'jupiter', label: 'Jupiter', name: 'Jupiter', orbit: 5.203, radius: 11.2},
];

/** Points spread evenly over a disc of radius 1, used to add up the starlight a planet covers. */
const SPOTS = Array.from({length: 120}, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 120);
  return [r * Math.cos(i * 2.39996), r * Math.sin(i * 2.39996)];
});

/** Share of starlight left when a planet of size k sits d star radii from the centre, with limb darkening. */
function light(d: number, k: number) {
  if (d >= 1 + k) return 1;
  let hidden = 0;
  for (const [x, y] of SPOTS) {
    const r2 = (d + x * k) ** 2 + (y * k) ** 2;
    if (r2 < 1) hidden += 1 - LIMB * (1 - Math.sqrt(1 - r2));
  }
  return 1 - ((hidden / SPOTS.length) * k * k) / (1 - LIMB / 3);
}

export function Transit({bins}: {bins: Results['bins']}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [id, setId] = useState('earth');
  const [tilt, setTilt] = useState(0.1);
  const [hits, setHits] = useState<Set<number> | null>(null);
  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isPhone = useMediaQuery('(max-width: 600px)');
  const isTight = useMediaQuery('(min-width: 940px) and (max-width: 1279px)');
  const planet = PLANETS.find(p => p.id === id)!;
  const odds = planet.orbit / SUN_IN_AU;
  const limit = (Math.asin(1 / odds) * 180) / Math.PI;
  const height = odds * Math.sin((tilt * Math.PI) / 180);
  const k = planet.radius / SUN_IN_EARTHS;
  const isSeen = height < 1 + k;
  const live = useRef({height, k});
  useEffect(() => {
    live.current = {height, k};
  }, [height, k]);

  useEffect(() => {
    const node = canvas.current!;
    const c = node.getContext('2d')!;
    let [w, h, frame] = [0, 0, 0];
    const draw = (t: number) => {
      const {height, k} = live.current;
      const isNarrow = w < 600;
      const [skyH, R] = [h * 0.72, Math.min(h * 0.29, w * 0.3)];
      const [cx, cy] = [w / 2, skyH * 0.53];
      const span = Math.min(2.1, (w / 2 - 8) / R);
      const at = isStill ? 0.5 : ((t / 6500) % 1.15);
      c.clearRect(0, 0, w, h);
      const disc = c.createRadialGradient(cx, cy, 0, cx, cy, R);
      for (let i = 0; i <= 10; i++) {
        const q = i / 10;
        const shade = 1 - LIMB * (1 - Math.sqrt(1 - q * q));
        disc.addColorStop(q, `rgb(${Math.round(255 * Math.min(1, shade * 1.04))},${Math.round(226 * shade ** 1.15)},${Math.round(178 * shade ** 1.5)})`);
      }
      c.fillStyle = disc;
      c.beginPath();
      c.arc(cx, cy, R, 0, Math.PI * 2);
      c.fill();

      const y = cy - height * R;
      const x = cx + (Math.min(1, at) * 2 - 1) * span * R;
      if (y > 14) {
        c.strokeStyle = 'rgba(246, 239, 230, 0.4)';
        c.lineWidth = 1;
        c.setLineDash([2, 6]);
        c.beginPath();
        c.moveTo(cx - span * R, y);
        c.lineTo(cx + span * R, y);
        c.stroke();
        c.setLineDash([]);
        if (at <= 1) {
          const pr = Math.max(2, k * R);
          c.fillStyle = '#0c0a09';
          c.strokeStyle = Math.hypot(x - cx, y - cy) > R ? 'rgb(246, 239, 230)' : 'rgba(12, 10, 9, 0.9)';
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(x, y, pr, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          if (pr < 5) {
            c.strokeStyle = Math.hypot(x - cx, y - cy) > R ? 'rgba(246, 239, 230, 0.7)' : 'rgba(12, 10, 9, 0.6)';
            c.lineWidth = 1;
            c.beginPath();
            c.arc(x, y, 11, 0, Math.PI * 2);
            c.stroke();
          }
        }
      } else {
        c.fillStyle = 'rgb(246, 239, 230)';
        c.font = `500 ${isNarrow ? 13 : 15}px "Archivo Variable", sans-serif`;
        c.textAlign = 'center';
        c.fillText('The planet passes far above this picture', cx, 22);
      }

      // Light curve, drawn under the star on the same horizontal scale. Its depth is scaled to the planet.
      const deepest = 1 - light(0, k);
      const [top, deep] = [skyH + 26, h * 0.17];
      const curveY = (px: number) => top + ((1 - light(Math.hypot((px - cx) / R, height), k)) / deepest) * deep;
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(246, 239, 230, 0.2)';
      c.beginPath();
      for (let px = cx - span * R; px <= cx + span * R; px += 2) c.lineTo(px, curveY(px));
      c.stroke();
      c.lineWidth = 2.5;
      c.strokeStyle = '#ffb066';
      c.beginPath();
      for (let px = cx - span * R; px <= (isStill ? cx + span * R : x); px += 2) c.lineTo(px, curveY(px));
      c.stroke();
    };
    const fit = new ResizeObserver(([entry]) => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      [w, h] = [entry.contentRect.width, entry.contentRect.height];
      node.width = Math.round(w * ratio);
      node.height = Math.round(h * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(0);
    });
    fit.observe(node);
    const tick = (t: number) => {
      draw(t);
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
      seen.disconnect();
    };
  }, [isStill]);

  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && !e.buttons) return;
    const box = e.currentTarget.getBoundingClientRect();
    const R = Math.min(box.height * 0.29, box.width * 0.3);
    const up = Math.max(0, (box.height * 0.72 * 0.53 - (e.clientY - box.top)) / R);
    setTilt(Math.min(MAX_TILT, Math.round(((Math.asin(Math.min(1, up / odds)) * 180) / Math.PI) * 1000) / 1000));
  };
  const choose = (next: string) => {
    setId(next);
    setHits(null);
  };
  const survey = () => {
    // Seen from a random direction, the cosine of the inclination is evenly spread from 0 to 1.
    const found = new Set<number>();
    for (let i = 0; i < VIEWERS; i++) if (Math.random() < 1 / odds) found.add(i);
    setHits(found);
  };
  const grid = useMemo(() => Array.from({length: VIEWERS}, (_, i) => [(i % 50) * 10 + 5, Math.floor(i / 50) * 10 + 5]), []);
  const longest = bins[bins.length - 1];

  return (
    <VStack as="section" className="lab">
      <VStack className="lab-grid">
          <VStack gap={3} className="lab-head">
            <Heading level={2} className="section-title">Try to catch Earth from another star</Heading>
            <Text as="p" display="block" className="lede">
              A planet only dims its star if its orbit is tilted almost exactly edge on to you. Drag the path up and see how
              little room there is.
            </Text>
          </VStack>
        <VStack gap={3} className="lab-picture">
          <canvas ref={canvas} className="lab-sky" role="img" onPointerDown={drag} onPointerMove={drag}
            aria-label={`${planet.name} at a tilt of ${tilt} degrees. ${isSeen ? 'It crosses the star and the light dips.' : 'It misses the star and the light stays flat.'}`} />
          <Text size="sm" color="secondary">
            Star and planet are to scale with each other. The orange line is the star&rsquo;s brightness, stretched to show the dip.
          </Text>
        </VStack>

        <VStack gap={5} className="lab-controls">
          {isPhone || isTight ? (
            <Selector label="Planet" value={id} onChange={choose} width="100%" size="lg"
              options={PLANETS.map(p => ({value: p.id, label: p.label}))} />
          ) : (
            <SegmentedControl value={id} onChange={choose} label="Planet" layout="fill" size="lg">
              {PLANETS.map(p => <SegmentedControlItem key={p.id} value={p.id} label={p.label} />)}
            </SegmentedControl>
          )}
          <VStack gap={2} aria-live="polite">
            <Text as="p" display="block" className="verdict" data-seen={isSeen || undefined}>{isSeen ? 'You would see it' : 'You would miss it'}</Text>
            <Text as="p" display="block" color="secondary">
              {planet.name} disappears once the tilt passes {limit < 1 ? limit.toFixed(2) : limit.toFixed(1)} degrees.
              {isSeen && ` At best it dims the star by ${(100 * (1 - light(0, k))).toPrecision(2)}%.`}
            </Text>
          </VStack>
          <Slider label="Tilt of the orbit" value={tilt} onChange={setTilt} min={0} max={MAX_TILT} step={0.01}
            valueDisplay="text" formatValue={v => `${v.toFixed(2)}°`} width="100%" />
          <VStack gap={3}>
            <svg viewBox="0 0 500 200" className="viewers" role="img"
              aria-label={hits ? `${hits.size} of 1,000 viewers saw a transit` : 'One thousand viewers, none asked yet'}>
              {grid.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={hits?.has(i) ? 4.4 : 2} className={hits?.has(i) ? 'hit' : 'miss'} />)}
            </svg>
            <Button label="Ask 1,000 random stars" variant="primary" size="lg" onClick={survey} />
            <Text as="p" display="block" color="secondary">
              {hits
                ? `${hits.size} of 1,000 would see it cross. The long-run average is ${(1000 / odds).toFixed(1)}.`
                : `How many stars, scattered in every direction, would ever see ${planet.id === 'hot' ? 'this planet' : planet.label} cross?`}
            </Text>
          </VStack>
        </VStack>
      </VStack>

      <VStack className="toll">
        <Heading level={2} className="toll-figure">{whole(longest.each)}</Heading>
        <Text as="p" display="block" className="lede">
          is how many planets each one we catch stands for, when its year lasts {longest.from} to {whole(longest.to)} days. All the rest
          have orbits tilted out of view. For years under {bins[0].to} days it is about {Math.round(bins[0].each)}. The real gap is wider
          still, because a telescope has to be watching on the right day.
        </Text>
      </VStack>
    </VStack>
  );
}
