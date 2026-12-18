import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import VisualizerPanel, { type VisualizerPanelProps } from './VisualizerPanel';

const useKernelReadoutMock = vi.hoisted(() => vi.fn(() => ({})));
const player: VisualizerPanelProps = {
    artworkAltText: 'Release artwork',
    artworkSrc: '/artwork.png',
    getAudioElement: () => null,
    getBufferHealth: () => ({}),
    playbackEngine: 'pending',
    preparePlayback: () => true,
    trackId: null,
    trackDurationSeconds: 0,
};

vi.mock('./use-kernel-readout', () => ({
    useKernelReadout: useKernelReadoutMock,
}));

describe('VisualizerPanel', () => {
    beforeEach(() => {
        useKernelReadoutMock.mockReturnValue({});
    });

    test('offers one text launcher without another artwork thumbnail or checkbox', () => {
        const html = renderToStaticMarkup(<VisualizerPanel {...player} />);

        expect(html).toContain('>Open visualizer</button>');
        expect(html).not.toContain('<img');
        expect(html).not.toContain('type="checkbox"');
    });

    test('keeps the launcher while eligible native HLS prepares its hls.js transition', () => {
        useKernelReadoutMock.mockReturnValue({
            availability: {
                available: false,
                reasons: ['native-hls-playback'],
                prefersReducedMotion: false,
            },
        });

        const html = renderToStaticMarkup(<VisualizerPanel {...player} />);

        expect(html).toContain('>Open visualizer</button>');
        expect(html).not.toContain('<img');
        expect(html).not.toContain('type="checkbox"');
    });

    test('does not offer the visualizer on an unsupported browser', () => {
        const html = renderToStaticMarkup(<VisualizerPanel {...player} playbackEngine="unsupported" />);

        expect(html).not.toContain('Open visualizer');
    });
});
