import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {whole} from './data';
import type {Results} from './data';

/** Set this once the project is on GitHub; the source and license links appear with it. */
const REPOSITORY: string | null = null;

const Out = ({href, children}: {href: string; children: ReactNode}) => (
  <Link href={href} target="_blank" rel="noreferrer" hasUnderline color="primary">{children}</Link>
);
const Item = ({href, name, children}: {href: string; name: string; children: ReactNode}) => (
  <Text as="p" display="block" color="secondary"><Out href={href}>{name}</Out>. {children}</Text>
);

export function Footer({data}: {data: Results | null}) {
  return (
    <VStack as="footer" className="footer" gap={10}>
      <VStack className="footer-columns">
        <VStack gap={3}>
          <Heading level={2} className="footer-title">About</Heading>
          <Text as="p" display="block" color="secondary">
            How the ways we search for planets shape the list we end up with. A learning project, not affiliated with
            NASA, and not an estimate of how common planets are.
          </Text>
          {REPOSITORY && <Text as="p" display="block"><Out href={REPOSITORY}>Source code</Out></Text>}
        </VStack>
        <VStack gap={3}>
          <Heading level={2} className="footer-title">Data</Heading>
          <Item href="https://exoplanetarchive.ipac.caltech.edu/docs/pscp_about.html" name="NASA Exoplanet Archive">
            Every confirmed planet{data && `, retrieved on ${data.retrieved}. ${whole(data.counts.controversial)} disputed ones are left out`}.
          </Item>
          <Item href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" name="NASA Planetary Fact Sheet">
            Orbits, masses and sizes of our own planets.
          </Item>
        </VStack>
        <VStack gap={3}>
          <Heading level={2} className="footer-title">References</Heading>
          <Item href="https://arxiv.org/abs/1001.2010" name="Winn, Transits and Occultations">The odds that an orbit lines up.</Item>
          <Item href="https://arxiv.org/abs/1410.4199" name="Winn and Fabrycky 2015">How surveys correct for what they miss.</Item>
          <Item href="https://exoplanetarchive.ipac.caltech.edu/docs/pscp_calc.html" name="Archive notes">Which values are calculated, not measured.</Item>
        </VStack>
      </VStack>
      <VStack className="footer-bar">
        <Text>Built by <Text weight="semibold">Sagnik</Text></Text>
        <Text>GitHub: <Out href="https://github.com/HalcyonVector">@HalcyonVector</Out></Text>
        {REPOSITORY && <Out href={REPOSITORY}>Repository</Out>}
        {REPOSITORY && <Out href={`${REPOSITORY}/blob/main/LICENSE`}>MIT License</Out>}
      </VStack>
    </VStack>
  );
}
