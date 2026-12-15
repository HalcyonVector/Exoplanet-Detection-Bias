import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/** A dark sky with starlight for ink; the accent is the colour of a cool orange star. */
export const nightTheme = defineTheme({
  name: 'night',
  extends: neutralTheme,
  typography: {
    scale: {base: 17, ratio: 1.2},
    body: {family: 'Archivo Variable', fallbacks: 'ui-sans-serif, system-ui, sans-serif'},
    heading: {family: 'Archivo Variable', fallbacks: 'ui-sans-serif, system-ui, sans-serif'},
  },
  tokens: {
    '--color-background-body': '#0c0a09',
    '--color-background-surface': '#151210',
    '--color-background-card': '#151210',
    '--color-background-muted': '#1f1b18',
    '--color-text-primary': '#f6efe6',
    '--color-text-secondary': '#b5aca1',
    '--color-text-accent': '#ffb066',
    '--color-accent': '#ffb066',
    '--color-on-accent': '#1a0f05',
    '--color-border': '#37312c',
    '--color-border-emphasized': '#6d645b',
    '--radius-inner': '3px',
    '--radius-element': '4px',
  },
});
