/**
 * `.astro` imports from plain TypeScript (u6 Step 13: `src/components/slots/filled.ts`).
 * `astro check` types `.astro` files itself; `tsc --noEmit` needs this shim to
 * resolve them. Each component is a function from its own props (unknown
 * here, so `never`) to rendered output; the importer states the props it uses.
 */
declare module '*.astro' {
  const component: (props: never) => unknown;
  export default component;
}
