import { startLoose } from './loose.ts';
import { startScene } from './scene.ts';

/** The Work page's script: the scene, and the loose thread beside the principles. */
document.querySelectorAll<HTMLElement>('[data-scene]').forEach((section) => {
  void startScene(section);
});
document.querySelectorAll<HTMLElement>('[data-loose]').forEach(startLoose);
