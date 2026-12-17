import React, { useState } from 'react';
import { Music2, Plus, Pencil, Trash2, X } from 'lucide-react';
import { LIMITS, Track, TRACK_STAGES, TrackStage } from '../types/release';

interface TracksViewProps {
  releaseTitle: string;
  tracks: Track[];
  onCreateTrack: (input: {
    title: string;
    bpm: number;
    musicalKey: string;
    length: string;
    stage: TrackStage;
  }) => Promise<void>;
  onUpdateTrack: (
    trackId: string,
    input: {
      title: string;
      bpm: number;
      musicalKey: string;
      length: string;
      stage: TrackStage;
    },
  ) => Promise<void>;
  onChangeStage: (trackId: string, stage: TrackStage) => Promise<void>;
  onDeleteTrack: (trackId: string) => Promise<void>;
}

export function TracksView({
  releaseTitle,
  tracks,
  onCreateTrack,
  onUpdateTrack,
  onChangeStage,
  onDeleteTrack,
}: TracksViewProps) {
  const [stageFilter, setStageFilter] = useState<'All' | TrackStage>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);

  const [title, setTitle] = useState('');
  const [bpm, setBpm] = useState('120');
  const [musicalKey, setMusicalKey] = useState('Am');
  const [length, setLength] = useState('3:30');
  const [stage, setStage] = useState<TrackStage>('Writing');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updatingStageId, setUpdatingStageId] = useState<string | null>(null);

  function openAddModal() {
    setEditingTrack(null);
    setTitle('');
    setBpm('120');
    setMusicalKey('Am');
    setLength('3:30');
    setStage('Writing');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(track: Track) {
    setEditingTrack(track);
    setTitle(track.title);
    setBpm(String(track.bpm));
    setMusicalKey(track.musicalKey);
    setLength(track.length);
    setStage(track.stage);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmedTitle = title.trim();
    const trimmedKey = musicalKey.trim();
    const trimmedLength = length.trim();
    const parsedBpm = Math.round(Number(bpm));

    if (!trimmedTitle || trimmedTitle.length > LIMITS.TITLE_MAX) {
      setFormError(`Title must be 1 to ${LIMITS.TITLE_MAX} characters.`);
      return;
    }
    if (Number.isNaN(parsedBpm) || parsedBpm < LIMITS.BPM_MIN || parsedBpm > LIMITS.BPM_MAX) {
      setFormError(`BPM must be between ${LIMITS.BPM_MIN} and ${LIMITS.BPM_MAX}.`);
      return;
    }
    if (!trimmedKey || trimmedKey.length > LIMITS.KEY_MAX) {
      setFormError(`Key must be 1 to ${LIMITS.KEY_MAX} characters.`);
      return;
    }
    if (!LIMITS.LENGTH_PATTERN.test(trimmedLength)) {
      setFormError('Length must use M:SS or MM:SS format (e.g. 3:42).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: trimmedTitle,
        bpm: parsedBpm,
        musicalKey: trimmedKey,
        length: trimmedLength,
        stage,
      };
      if (editingTrack) {
        await onUpdateTrack(editingTrack.id, payload);
      } else {
        await onCreateTrack(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save track.');
    } finally {
      setSaving(false);
    }
  }

  async function handleStageSelect(trackId: string, nextStage: TrackStage) {
    setUpdatingStageId(trackId);
    try {
      await onChangeStage(trackId, nextStage);
    } finally {
      setUpdatingStageId(null);
    }
  }

  const filteredTracks =
    stageFilter === 'All' ? tracks : tracks.filter((t) => t.stage === stageFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Tracks</h1>
          <p className="text-sm text-[#A1A1B5]">
            {releaseTitle} &middot;{' '}
            <span className="font-mono tabular-nums">
              {tracks.filter((t) => t.stage === 'Done').length}/{tracks.length} Done
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add track
        </button>
      </div>

      {/* Stage Filter Segmented Bar */}
      <div className="flex items-center gap-1 p-1 bg-[#13131B] border border-[#242434] rounded-xl overflow-x-auto">
        {(['All', ...TRACK_STAGES] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setStageFilter(option)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              stageFilter === option
                ? 'bg-[#8B5CF6] text-white'
                : 'text-[#A1A1B5] hover:text-white'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {tracks.length === 0 ? (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#1C1C27] border border-[#2E2E42] flex items-center justify-center mx-auto">
            <Music2 className="w-6 h-6 text-[#A78BFA]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-white">No tracks added yet</h2>
            <p className="text-sm text-[#A1A1B5]">
              Add your tracks with BPM, key, and length, then advance each song through Writing,
              Mixing, Mastering, and Done.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add first track
          </button>
        </div>
      ) : filteredTracks.length === 0 ? (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm text-[#D4D4E0]">No tracks in the {stageFilter} stage.</p>
          <button
            type="button"
            onClick={() => setStageFilter('All')}
            className="text-xs font-medium text-[#A78BFA] hover:underline py-2"
          >
            Show all tracks
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredTracks.map((track, idx) => (
              <div
                key={track.id}
                className="bg-[#13131B] border border-[#242434] rounded-2xl p-4 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-mono tabular-nums text-[#8E8EA6]">
                      Track {idx + 1} &middot; {track.bpm} BPM &middot; {track.musicalKey} &middot;{' '}
                      {track.length}
                    </div>
                    <h3 className="text-base font-semibold text-white truncate">{track.title}</h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(track)}
                      aria-label={`Edit ${track.title}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteTrack(track.id)}
                      aria-label={`Delete ${track.title}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-[#F87171] hover:bg-[#DC2626]/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B0B10] border border-[#242434] rounded-xl">
                  {TRACK_STAGES.map((st) => {
                    const active = track.stage === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingStageId === track.id}
                        onClick={() => void handleStageSelect(track.id, st)}
                        className={`py-2 px-1.5 text-[11px] font-medium rounded-lg transition-colors min-h-[40px] whitespace-nowrap ${
                          active
                            ? st === 'Done'
                              ? 'bg-[#10B981]/20 text-[#34D399]'
                              : 'bg-[#8B5CF6] text-white'
                            : 'text-[#8E8EA6] hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Studio Table */}
          <div className="hidden md:block bg-[#13131B] border border-[#242434] rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#242434] text-xs font-medium text-[#8E8EA6]">
                  <th className="py-3.5 px-5 w-12">#</th>
                  <th className="py-3.5 px-4">Title</th>
                  <th className="py-3.5 px-4 text-right">BPM</th>
                  <th className="py-3.5 px-4">Key</th>
                  <th className="py-3.5 px-4 text-right">Length</th>
                  <th className="py-3.5 px-4">Stage</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242434] text-sm">
                {filteredTracks.map((track, idx) => (
                  <tr key={track.id} className="hover:bg-[#191924] transition-colors">
                    <td className="py-3 px-5 font-mono tabular-nums text-xs text-[#8E8EA6]">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{track.title}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#D4D4E0]">
                      {track.bpm}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#D4D4E0]">{track.musicalKey}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#D4D4E0]">
                      {track.length}
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1 p-1 bg-[#0B0B10] border border-[#242434] rounded-lg">
                        {TRACK_STAGES.map((st) => {
                          const active = track.stage === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={updatingStageId === track.id}
                              onClick={() => void handleStageSelect(track.id, st)}
                              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                                active
                                  ? st === 'Done'
                                    ? 'bg-[#10B981]/20 text-[#34D399]'
                                    : 'bg-[#8B5CF6] text-white'
                                  : 'text-[#8E8EA6] hover:text-white'
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(track)}
                          aria-label={`Edit ${track.title}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#242434]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteTrack(track.id)}
                          aria-label={`Delete ${track.title}`}
                          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-[#F87171] hover:bg-[#DC2626]/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Add / Edit Track Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="track-modal-title"
        >
          <div className="w-full sm:max-w-lg bg-[#13131B] border border-[#272736] rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#272736]">
              <h2 id="track-modal-title" className="text-lg font-semibold text-white">
                {editingTrack ? 'Edit track' : 'Add track'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <p className="text-sm text-[#FCA5A5] bg-[#DC2626]/10 border border-[#DC2626]/40 rounded-lg px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div className="space-y-1.5">
                <label htmlFor="track-title" className="block text-sm font-medium text-[#D4D4E0]">
                  Track title
                </label>
                <input
                  id="track-title"
                  type="text"
                  required
                  maxLength={LIMITS.TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Night Train Static"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white placeholder-[#6B6B80] min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="track-bpm" className="block text-sm font-medium text-[#D4D4E0]">
                    BPM
                  </label>
                  <input
                    id="track-bpm"
                    type="number"
                    min={LIMITS.BPM_MIN}
                    max={LIMITS.BPM_MAX}
                    required
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="track-key" className="block text-sm font-medium text-[#D4D4E0]">
                    Key
                  </label>
                  <input
                    id="track-key"
                    type="text"
                    required
                    maxLength={LIMITS.KEY_MAX}
                    value={musicalKey}
                    onChange={(e) => setMusicalKey(e.target.value)}
                    placeholder="F#m"
                    className="w-full px-3 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="track-length"
                    className="block text-sm font-medium text-[#D4D4E0]"
                  >
                    Length
                  </label>
                  <input
                    id="track-length"
                    type="text"
                    required
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    placeholder="3:44"
                    className="w-full px-3 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-[#D4D4E0]">Production stage</span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B0B10] border border-[#242434] rounded-xl">
                  {TRACK_STAGES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setStage(option)}
                      className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors min-h-[40px] ${
                        stage === option
                          ? 'bg-[#8B5CF6] text-white'
                          : 'text-[#A1A1B5] hover:text-white'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#D4D4E0] bg-[#1C1C27] hover:bg-[#272736] rounded-lg min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 rounded-lg min-h-[44px]"
                >
                  {saving ? 'Saving...' : editingTrack ? 'Save track' : 'Add track'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
