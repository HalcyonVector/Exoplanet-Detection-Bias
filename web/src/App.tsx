import {useEffect, useState} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {Footer} from './Footer';
import {Story} from './Story';
import {Transit} from './Transit';
import type {Planet, Results, Summary} from './data';

export default function App({summary}: {summary: Summary}) {
  const [planets, setPlanets] = useState<Planet[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}results.json`)
      .then(r => (r.ok ? r.json() as Promise<Results> : Promise.reject(new Error(String(r.status)))))
      .then(results => setPlanets(results.planets), () => setHasFailed(true));
  }, []);

  return (
    <>
      <VStack as="main">
        <Story data={summary} planets={planets} hasFailed={hasFailed} />
        <Transit bins={summary.bins} />
      </VStack>
      <Footer data={summary} />
    </>
  );
}
