import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {METHODS, short, whole} from './data';
import type {Planet, Summary} from './data';
import {Sky} from './sky';
import type {Scene} from './sky';

const FIRST_YEAR = 1992;
const INTRO_SECONDS = 9;
const ORBITS: Scene = {unroll: 0, near: -2.5, far: 1.65, light: -1.9, heavy: 4.05, lean: 0.56, method: null, earthBox: 0};
const SCENES: Scene[] = [
  ORBITS,
  {...ORBITS, far: 0.1, lean: 0.72, method: 0},
  {...ORBITS, far: 1.0, lean: 0.85, method: 1},
  {...ORBITS, far: 1.1, lean: 0.85, method: 2},
  {...ORBITS, far: 3.9, lean: 0.6, method: 3},
  {...ORBITS, unroll: 1, far: 4.4, lean: 0.85},
  {...ORBITS, unroll: 1, near: -0.95, far: 0.95, light: -1.15, heavy: 1.15, lean: 0.85, earthBox: 1},
];

type Hover = {planet: Planet; x: number; y: number} | null;

/** The text shows at once. `planets` is null until the list has loaded, and the star map waits for it. */
export function Story({data, planets, hasFailed}: {data: Summary; planets: Planet[] | null; hasFailed: boolean}) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef<Sky | null>(null);
  const intro = useRef(0);
  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)');
  const {lastYear, perYear, twins} = data;
  const [year, setYear] = useState(lastYear);
  const [hover, setHover] = useState<Hover>(null);

  const replay = useCallback(() => {
    cancelAnimationFrame(intro.current);
    if (isStill) return;
    const begun = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - begun) / 1000 / INTRO_SECONDS);
      const next = Math.round(FIRST_YEAR + (lastYear - FIRST_YEAR) * k);
      sky.current?.setYear(next);
      setYear(next);
      if (k < 1) intro.current = requestAnimationFrame(step);
    };
    intro.current = requestAnimationFrame(step);
  }, [isStill, lastYear]);

  useEffect(() => {
    if (!planets) return;
    const node = canvas.current!;
    const engine = new Sky(node, planets, data.solar, SCENES[0], isStill);
    sky.current = engine;
    engine.onHover = (planet, x, y) => setHover(planet && {planet, x, y});
    const fit = new ResizeObserver(([entry]) => engine.resize(entry.contentRect.width, entry.contentRect.height));
    fit.observe(node);
    const seen = new IntersectionObserver(([entry]) => (entry.isIntersecting ? engine.start() : engine.stop()));
    seen.observe(node);
    let current = -1;
    const onScroll = () => {
      const passed = -section.current!.getBoundingClientRect().top / window.innerHeight;
      const index = Math.max(0, Math.min(SCENES.length - 1, Math.floor(passed + 0.55)));
      if (index === current) return;
      current = index;
      engine.goTo(SCENES[index]);
      if (index > 0) {
        cancelAnimationFrame(intro.current);
        engine.setYear(lastYear);
        setYear(lastYear);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    if (window.scrollY < window.innerHeight * 0.4) replay();
    return () => {
      engine.stop();
      fit.disconnect();
      seen.disconnect();
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(intro.current);
    };
  }, [data, planets, isStill, lastYear, replay]);

  const known = useMemo(() => {
    let total = 0;
    for (const [y, n] of Object.entries(perYear)) if (Number(y) <= year) total += n;
    return total;
  }, [perYear, year]);
  const count = (i: number) => whole(data.methods[i].planets);

  return (
    <VStack as="section" ref={section} className="story"
      onPointerMove={e => {
        const box = canvas.current!.getBoundingClientRect();
        sky.current?.point({x: e.clientX - box.left, y: e.clientY - box.top});
      }}
      onPointerLeave={() => sky.current?.point(null)}>
      <VStack className="stage">
        <canvas ref={canvas} className="sky" role="img"
          aria-label={`${whole(data.counts.withOrbit)} known planets circling a single centre, spaced by distance from their star and coloured by the star's temperature, with the orbits of our own eight planets for scale.`} />
        {hover && (
          <VStack className="tip" style={{left: hover.x, top: hover.y}} data-flip={hover.x > window.innerWidth - 260 || undefined}>
            <Text weight="semibold">{hover.planet[0]}</Text>
            <Text size="sm" color="secondary">{METHODS[hover.planet[1]]}, {hover.planet[2]}</Text>
            <Text size="sm" color="secondary">
              {short(hover.planet[3])} AU from its star{hover.planet[4] !== null && `, ${short(hover.planet[4])} Earth masses`}
            </Text>
          </VStack>
        )}
      </VStack>

      <VStack as="header" className="step step-hero" gap={5}>
        <Heading level={1} className="title">We only find the planets that are easy to find</Heading>
        <Text as="p" display="block" className="lede">
          Each dot is a real planet, placed by its distance from its star and tinted by that star&rsquo;s light.
          The rings are the orbits of our own eight.
        </Text>
        <VStack className="clock">
          <Text className="clock-year">{String(year)}</Text>
          <VStack gap={1}>
            <Text>{whole(known)} planets with a known orbit</Text>
            {!isStill && !hasFailed && <Button label="Replay the discoveries" variant="secondary" size="sm" onClick={replay} />}
          </VStack>
        </VStack>
        {hasFailed && <Banner className="map-error" status="error" title="The planet map did not load" description="Reload the page to try again." />}
        <VStack className="heat" gap={1}>
          <VStack className="heat-bar" />
          <VStack className="heat-ends"><Text size="sm" color="secondary">Cool stars</Text><Text size="sm" color="secondary">Hot stars</Text></VStack>
        </VStack>
      </VStack>

      <Step figure={count(0)} title="crossed in front of their star">
        Three in four of all known planets were caught this way. A close orbit is far more likely to line up with us,
        so the finds crowd in tighter than Mercury. {whole(data.counts.transitUnder100d)}% have a year under 100 days.
      </Step>
      <Step figure={count(1)} title="made their star wobble">
        This reaches as far out as Earth, but it takes weight to move a star. Of the {whole(data.counts.wobbleNearEarth)} weighed
        near Earth&rsquo;s distance, {whole(data.counts.wobbleGiantShare)}% are at least as heavy as Saturn.
      </Step>
      <Step figure={count(2)} title="bent the light behind them">
        When one star drifts in front of another, its gravity brightens the far one, and a planet adds a blip. It
        happens once and never repeats.
      </Step>
      <Step figure={count(3)} title="had their picture taken">
        Only giants far from the glare of their star show up in a photograph. Most of these orbit beyond Neptune.
      </Step>
      <Step figure={whole(data.counts.plotted)} title="have really been weighed">
        Unrolled by distance and mass, half the sky falls away. {whole(data.counts.massEstimated)} of the masses in the
        archive are guesses worked out from a planet&rsquo;s size, so they are left out here. Of those that stay,{' '}
        {whole(data.counts.massMinimum)} are minimum masses, because a wobble does not show how the orbit is tilted.
      </Step>
      <Step figure={String(twins)} title="come close to Earth">
        The box holds anything within a factor of two of Earth&rsquo;s distance and mass. Both planets circle stars about
        a tenth as heavy as the Sun, too faint to keep them from freezing. Read how the{' '}
        <Link href="https://arxiv.org/abs/1407.1115" target="_blank" rel="noreferrer" hasUnderline color="primary">2013 find</Link> and the{' '}
        <Link href="https://arxiv.org/abs/1703.08548" target="_blank" rel="noreferrer" hasUnderline color="primary">2016 find</Link> were made.
      </Step>
    </VStack>
  );
}

function Step({figure, title, children}: {figure: string; title: string; children: React.ReactNode}) {
  return (
    <VStack className="step">
      <VStack className="step-body" gap={3}>
        <Heading level={2} className="step-title"><Text type="inherit" className="step-figure">{figure}</Text> {title}</Heading>
        <Text as="p" display="block" className="step-copy">{children}</Text>
      </VStack>
    </VStack>
  );
}
