# Olos

A WebGL2 music visualizer for an existing audio element or live Web Audio graph. Audio analysis drives a modular
render graph, continuous movement and transitions between eight authored compositions.

## Studio

Run `pnpm install` and `pnpm dev` from this directory, then open
[Olos Studio](http://localhost:26010). Choose **Open local audio…** or put Ogg files
in the ignored `studio/audio/` directory before starting the server. Audio selected in
the browser stays in that tab.

**Performance** follows the music automatically. **Studio** opens the composition controls,
graph editor and diagnostics. See the [Studio guide](studio/README.md).

## Vite and React

Install from Git with `pnpm add olos@git+https://github.com/chris-arsenault/olos.git#main`.
Pin the full commit in place of `main` for a reproducible release. The package exports
TypeScript source for Vite 6 or 7 and React 19. The host builds it without a prepare script.

Add the plugin to the host's Vite configuration. It bundles the AudioWorklet and serves
the mask library at `/masks/` in development and production.

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { olos } from 'olos/vite';

export default defineConfig({ plugins: [olos(), react()] });
```

Keep the audio element mounted for the lifetime of the player. Pass the current track
identity and duration when they change.

```tsx
import { lazy, Suspense, useRef } from 'react';
const VisualizerPanel = lazy(() => import('olos'));

export function Player({ url, duration }: { url: string; duration: number }) {
    const audio = useRef<HTMLAudioElement>(null);
    return <>
        <audio ref={audio} src={url} controls />
        <Suspense fallback={null}>
            <VisualizerPanel getAudioElement={() => audio.current}
                playbackEngine="media-element" trackId={url} trackDurationSeconds={duration} />
        </Suspense>
    </>;
}
```

Use same-origin audio or configure CORS for Web Audio. For streaming playback, report
the actual engine and provide `preparePlayback` to request a switch during the click.
The host owns HLS switching. The panel waits while the engine is pending and never
taps native HLS. Optional buffer telemetry lets Olos reduce rendering cost during stalls.

For a custom canvas, `olos/kernel` exports `resolveAvailability`, `startKernel` and
`createConductor`. Check availability before starting, call
`handle.setConductor(createConductor())` for automatic performances, and call
`handle.stop()` when the surface closes. Studio and React Flow stay outside the player.

### Live Web Audio

For a synth or mixer, pass its stereo output node as `source` and provide `isPlaying`.
The host owns the speaker connection and starts the context from a user gesture.
Olos reads the context clock while the transport runs. Stopping the kernel disconnects
only analysis. Use one active kernel per source.

```ts
const { resolveAvailability, startKernel, createConductor } = await import('olos/kernel');
const support = resolveAvailability('audio-node');
if (support.available) {
    const handle = startKernel({
        source: masterOutput, isPlaying: () => transport.running, canvas,
        trackId: 'live', trackDurationSeconds: 0,
        prefersReducedMotion: support.prefersReducedMotion,
        onReadout: updateMeters,
    });
    handle.setConductor(createConductor());
    dialog.addEventListener('close', () => handle.stop(), { once: true });
}
```

## Development

Run `pnpm lint`, `pnpm test` and `pnpm build`. The build checks TypeScript and bundles
both library entries. See the [engine guide](docs/visualizer.md),
[specification](docs/visualizer-spec.md), [render harness](docs/testing.md),
[mask library](docs/visualizer-masks.md) and [architecture decisions](docs/adr/README.md).

Extracted from [Tsonu Music](https://github.com/chris-arsenault/tsonu-music) at `a802303`.
