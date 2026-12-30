import { startPull } from './pull.ts';
import { startWeb } from './web.ts';

/** The guides' script: the thread that is pulled through one loop, and the agents to pick. */
document.querySelectorAll<SVGElement>('[data-pull]').forEach(startPull);
document.querySelectorAll<SVGElement>('[data-web]').forEach(startWeb);
