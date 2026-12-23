import {StrictMode} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {nightTheme} from './themes/night/night.js';
import App from './App';
import type {Summary} from './data';

/** The whole page. The build renders it to HTML and the browser takes over from there, so both must use this. */
export const Page = ({summary}: {summary: Summary}) => (
  <StrictMode>
    <Theme theme={nightTheme} mode="dark">
      <App summary={summary} />
    </Theme>
  </StrictMode>
);
