import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import {nightTheme} from './themes/night/night.js';
import './themes/night/night.css';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import App from './App';
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={nightTheme} mode="dark">
      <App />
    </Theme>
  </StrictMode>,
);
