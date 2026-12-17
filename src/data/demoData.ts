import { ReleaseBundle } from '../types/release';
import { addDaysToYmd, getTodayYmd } from '../utils/releaseMetrics';

export const DEMO_EP_ARTWORK = '/src/assets/images/demo_ep_cover_1797543782623.jpg';
export const STUDIO_BACKDROP_IMAGE = '/src/assets/images/studio_backdrop_1797543783576.jpg';

export function createDemoReleaseBundle(): ReleaseBundle {
  const today = getTodayYmd();
  const releaseDate = addDaysToYmd(today, 24);
  const releaseId = 'demo-glass-meridian-ep';
  const ownerId = 'demo-artist';

  return {
    release: {
      id: releaseId,
      ownerId,
      title: 'Glass Meridian',
      type: 'EP',
      releaseDate,
      budgetCad: 2400,
      artworkUrl: DEMO_EP_ARTWORK,
    },
    tracks: [
      {
        id: 'demo-track-1',
        ownerId,
        releaseId,
        title: 'Night Train Static',
        bpm: 118,
        musicalKey: 'F#m',
        length: '3:44',
        stage: 'Done',
      },
      {
        id: 'demo-track-2',
        ownerId,
        releaseId,
        title: 'Velvet Echoes',
        bpm: 124,
        musicalKey: 'Am',
        length: '4:12',
        stage: 'Mastering',
      },
      {
        id: 'demo-track-3',
        ownerId,
        releaseId,
        title: 'Cold Neon',
        bpm: 105,
        musicalKey: 'Dm',
        length: '3:28',
        stage: 'Mixing',
      },
      {
        id: 'demo-track-4',
        ownerId,
        releaseId,
        title: 'Afterglow (Outro)',
        bpm: 92,
        musicalKey: 'Cmaj',
        length: '2:56',
        stage: 'Writing',
      },
    ],
    tasks: [
      {
        id: 'demo-task-1',
        ownerId,
        releaseId,
        title: 'Finalize cover artwork (3000×3000px JPG/PNG)',
        category: 'Artwork',
        dueDate: addDaysToYmd(today, -5),
        done: true,
      },
      {
        id: 'demo-task-2',
        ownerId,
        releaseId,
        title: 'Confirm track titles, BPM, keys & writer splits',
        category: 'Details',
        dueDate: addDaysToYmd(today, -3),
        done: false, // Intentionally overdue so Dashboard highlights it
      },
      {
        id: 'demo-task-3',
        ownerId,
        releaseId,
        title: 'Lock ISRC / UPC codes and explicit tags',
        category: 'Details',
        dueDate: addDaysToYmd(today, -1),
        done: false, // Intentionally overdue
      },
      {
        id: 'demo-task-4',
        ownerId,
        releaseId,
        title: 'Prepare canvas / vertical visual teaser assets',
        category: 'Artwork',
        dueDate: addDaysToYmd(today, 6),
        done: true,
      },
      {
        id: 'demo-task-5',
        ownerId,
        releaseId,
        title: 'Upload final WAV masters & artwork to distributor',
        category: 'Upload',
        dueDate: addDaysToYmd(today, 10),
        done: false,
      },
      {
        id: 'demo-task-6',
        ownerId,
        releaseId,
        title: 'Submit Spotify for Artists editorial playlist pitch',
        category: 'Upload',
        dueDate: addDaysToYmd(today, 16),
        done: false,
      },
    ],
    expenses: [
      {
        id: 'demo-exp-1',
        ownerId,
        releaseId,
        description: 'Studio vocal & synth tracking session',
        amountCad: 420,
        date: addDaysToYmd(today, -14),
      },
      {
        id: 'demo-exp-2',
        ownerId,
        releaseId,
        description: 'Cover art direction & prism photography',
        amountCad: 350,
        date: addDaysToYmd(today, -9),
      },
      {
        id: 'demo-exp-3',
        ownerId,
        releaseId,
        description: 'EP mastering deposit (4 tracks)',
        amountCad: 380,
        date: addDaysToYmd(today, -4),
      },
      {
        id: 'demo-exp-4',
        ownerId,
        releaseId,
        description: 'Distributor annual release plan',
        amountCad: 45,
        date: addDaysToYmd(today, -2),
      },
    ],
  };
}
