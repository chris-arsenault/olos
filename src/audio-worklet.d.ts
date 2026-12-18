/**
 * URL of a processor bundled by `vite-plugins/olos.mjs` into a single import-free script,
 * ready to hand to `audioWorklet.addModule`.
 */
declare module '*?audio-worklet' {
    const url: string;
    export default url;
}
