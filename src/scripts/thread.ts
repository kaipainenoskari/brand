import './guide.ts';
import { startThread } from './loop-story.ts';

/** Home's script: starts the loop story, and the guides' loop drawing further down. */
document.querySelectorAll<HTMLElement>('[data-thread]').forEach((section) => {
  void startThread(section);
});
