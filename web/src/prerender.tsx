import {renderToString} from 'react-dom/server';
import {Page} from './Page';
import type {Summary} from './data';

export const render = (summary: Summary) => renderToString(<Page summary={summary} />);
