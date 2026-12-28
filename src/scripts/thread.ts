import { startThread } from './loop-story.ts';

/** The one script the site serves, on Home and Work: starts every thread on the page. */
document.querySelectorAll<HTMLElement>('[data-thread]').forEach((section) => {
  void startThread(section);
});
