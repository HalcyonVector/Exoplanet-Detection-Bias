import {useEffect, useState} from 'react';
import {Banner} from '@astryxdesign/core/Banner';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Footer} from './Footer';
import {Story} from './Story';
import {Transit} from './Transit';
import type {Results} from './data';

export default function App() {
  const [data, setData] = useState<Results | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}results.json`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setData, () => setHasFailed(true));
  }, []);

  return (
    <>
      <VStack as="main">
        {data ? (
          <>
            <Story data={data} />
            <Transit bins={data.bins} />
          </>
        ) : (
          <VStack className="waiting">
            {hasFailed
              ? <Banner status="error" title="The planet data did not load" description="Reload the page to try again." />
              : <Text color="secondary">Loading the planets</Text>}
          </VStack>
        )}
      </VStack>
      <Footer data={data} />
    </>
  );
}
