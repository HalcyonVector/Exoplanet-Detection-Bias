import {createRoot, hydrateRoot} from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import './themes/night/night.css';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import {Page} from './Page';

const root = document.getElementById('root')!;
const page = <Page summary={JSON.parse(document.getElementById('summary')!.textContent!)} />;
// The published page already holds its text. The development server sends an empty one.
if (root.hasChildNodes()) hydrateRoot(root, page);
else createRoot(root).render(page);
