import { startThread } from './loop-story.ts';

/** Home's script: starts the loop story. */
document.querySelectorAll<HTMLElement>('[data-thread]').forEach((section) => {
  void startThread(section);
});
