# Olos

Run `pnpm dev` for Studio on port 26010. Keep local tracks in the ignored
`studio/audio/` directory. Run `pnpm lint`, `pnpm test`, and `pnpm build` from the root.
The React panel and kernel are public entry points. Keep Studio and React Flow out of both.
See [the visualizer guide](docs/visualizer.md) and [the decisions](docs/adr/README.md).

## Critical rules

- **Playback outranks visualization.** Nothing in the visualizer may degrade audio. The analyser
  is a parallel dead-end branch; the audio path is `source → gain → destination` unconditionally.
  See [ADR-0001](./docs/adr/0001-visualizer-audio-tap-policy.md) and
  [ADR-0004](./docs/adr/0004-visualizer-playback-supremacy.md).
- **`createMediaElementSource` is irreversible.** The player's audio element is mounted once for
  the page's lifetime. Tap it lazily on first activation, once, and never on the native-HLS path.
- **Visualizer decision logic goes in `core/`** as pure modules over plain data, unit-tested in the
  Node environment. `host/` gathers state and applies decisions; it makes none. See
  [ADR-0003](./docs/adr/0003-visualizer-pure-core-thin-shell.md).
- **Visual time comes from the playback clock**, never from `requestAnimationFrame`, track time
  alone, or a precomputed BPM.
- **Every scene reaches the screen through `compileGraph`.** An authored graph may skip the scene
  grammar; it may not skip port typing, required inputs, or cycle declaration. The graph editor is
  mounted only by the checked-in Visualizer Lab; the public player must not import or expose it. See
  [ADR-0010](./docs/adr/0010-visualizer-authored-scene-graphs.md) and
  [ADR-0011](./docs/adr/0011-visualizer-graph-editor-canvas.md).
- **Nothing in the visualizer may average by default.** `smoothing-lint.test.ts` counts the
  operations that destroy structure and its per-kind ceilings may only fall. A plugin that feeds its
  own output back may not read material through a filter at all. See
  [ADR-0019](./docs/adr/0019-visualizer-structure-preserving-recirculation.md).

## Working on the visualizer

Four things this subsystem has taught expensively. They are here because each one cost weeks and
none of them is visible from the code.

- **Measure the middle of a chain, not its ends.** Every wrong conclusion in this subsystem's
  history came from inferring a middle stage from its two ends.
- **Measure the consumer as well as the producer.** One pass fixed a producer emitting four channels
  in the bottom one percent of their range and stopped there; the consumers were still authored
  against a distribution nothing had, and the median binding traversed a fifth of its range for
  another month.
- **Check the arithmetic of a fix, not only its shape.** A convex accumulator was the right idea
  about washout applied where it forbade the thing the subsystem exists to do, and it survived two
  ADRs because every reading of it was about what it prevented rather than about what its steady
  state actually was.
- **A property with no check degrades to zero.** Loop gain, terminal count and operand independence
  are computed numbers that fail a build, and they hold. Structure had no check and was destroyed by
  round after round of individually defensible changes. Before relying on a property, ask what
  fails when it stops being true.

Brightness and coverage cannot tell a picture from a wash — a vivid scene and a featureless grey one
score the same on both. `harness/` measures structure, read against the same scene rendered
with its memory blanked.
