import { startLoose } from './loose.ts';

/** The About page's script: the loose thread beside the roles. */
document.querySelectorAll<HTMLElement>('[data-loose]').forEach(startLoose);
