import React, { useState } from 'react';
import { Disc3, Link2, Minus, Music2, RotateCcw } from 'lucide-react';
import { readStorage, writeStorage } from '../utils';

interface PlaylistPreset {
  id: string;
  label: string;
  title: string;
  embedUrl: string;
}

const PRESET_PLAYLISTS: PlaylistPreset[] = [
  {
    id: 'viral-id',
    label: 'Viral ID',
    title: 'Viral 50 – Indonesia',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX4pfBtTSdtAB?utm_source=generator&theme=0',
  },
  {
    id: 'top-id',
    label: 'Top 50',
    title: 'Top 50 – Indonesia',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DXclTvztim0da?utm_source=generator&theme=0',
  },
  {
    id: 'global',
    label: 'Global',
    title: "Today's Top Hits",
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator&theme=0',
  },
  {
    id: 'lofi',
    label: 'Lo-Fi',
    title: 'Lofi Beats',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',
  },
];

const MUSIC_STORAGE_KEY = 'cwiyo_music_embed_v1';

interface SavedMusicState {
  presetId: string;
  customEmbedUrl?: string;
}

function parseSpotifyEmbedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(
    /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]{10,32})(?:[?#].*)?$/,
  );
  if (!match) return null;
  const [, type, id] = match;
  return `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`;
}

export const MusicWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasActivated, setHasActivated] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customLinkInput, setCustomLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const [musicState, setMusicState] = useState<SavedMusicState>(() =>
    readStorage<SavedMusicState>(MUSIC_STORAGE_KEY, { presetId: 'viral-id' }),
  );

  const activePreset =
    PRESET_PLAYLISTS.find((p) => p.id === musicState.presetId) ??
    PRESET_PLAYLISTS[0];
  const currentEmbedUrl = musicState.customEmbedUrl || activePreset.embedUrl;

  const updateMusicState = (next: SavedMusicState) => {
    setMusicState(next);
    writeStorage(MUSIC_STORAGE_KEY, next);
  };

  const handleToggle = () => {
    if (!hasActivated) setHasActivated(true);
    setIsOpen((prev) => !prev);
  };

  const handleApplyCustomLink = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    const parsed = parseSpotifyEmbedUrl(customLinkInput);
    if (!parsed) {
      setLinkError(
        'Tempel link lagu/playlist Spotify yang valid (open.spotify.com/...).',
      );
      return;
    }
    updateMusicState({ presetId: 'custom', customEmbedUrl: parsed });
    setCustomLinkInput('');
    setShowCustomInput(false);
  };

  return (
    <>
      {/* Floating compact Spotify mini-player panel (stays mounted after first open so music keeps playing) */}
      {hasActivated && (
        <div
          aria-hidden={!isOpen}
          className={`fixed bottom-22 left-4 sm:left-6 z-40 w-[calc(100vw-2rem)] max-w-[336px] rounded-[24px] bg-[#fcfaff]/96 backdrop-blur-md border-[1.5px] border-[#c8b2f2] shadow-[0_14px_38px_rgba(52,35,82,0.22)] p-3.5 space-y-2.5 transition-all duration-200 origin-bottom-left ${
            isOpen
              ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 scale-95 translate-y-3 pointer-events-none'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#98b4f4] via-[#a580e8] to-[#d96ea8] flex items-center justify-center text-white shrink-0">
                <Music2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#342352] leading-tight truncate">
                  Musik Kedai Cwiyo
                </p>
                <p className="text-[10px] font-bold text-[#6f4fc4] truncate">
                  {musicState.customEmbedUrl
                    ? 'Playlist / Lagu Pilihanmu'
                    : activePreset.title}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="min-w-[32px] min-h-[32px] rounded-xl bg-[#f1e9ff] hover:bg-[#e3d4fc] text-[#4b2d80] flex items-center justify-center transition-colors shrink-0"
              aria-label="Sembunyikan pemutar musik (musik tetap jalan)"
              title="Sembunyikan (musik tetap jalan)"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* Preset playlist selector */}
          <div className="grid grid-cols-4 gap-1.5">
            {PRESET_PLAYLISTS.map((preset) => {
              const selected =
                !musicState.customEmbedUrl && musicState.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateMusicState({ presetId: preset.id })}
                  className={`min-h-[30px] px-1.5 rounded-full text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-[#342352] text-[#f4ecff]'
                      : 'bg-[#f4eeff] hover:bg-[#e7dcff] text-[#4b2d80] border border-[#cfb9f5]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Official Spotify Embed */}
          <div className="rounded-2xl overflow-hidden bg-[#191414]">
            <iframe
              key={currentEmbedUrl}
              title={`Spotify Player - ${activePreset.title}`}
              src={currentEmbedUrl}
              width="100%"
              height="152"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block w-full"
            />
          </div>

          {/* Custom Spotify link toggle */}
          {!showCustomInput ? (
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#665c96] px-0.5">
              <span>Tekan Play di pemutar Spotify</span>
              <button
                type="button"
                onClick={() => {
                  setLinkError(null);
                  setShowCustomInput(true);
                }}
                className="text-[#7c3aed] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <Link2 className="w-3 h-3" />
                <span>Ganti link</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleApplyCustomLink} className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="url"
                  value={customLinkInput}
                  onChange={(e) => setCustomLinkInput(e.target.value)}
                  placeholder="Link lagu/playlist Spotify..."
                  className="flex-1 min-w-0 min-h-[34px] px-3 rounded-xl bg-white border border-[#e3d4fc] text-xs font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                />
                <button
                  type="submit"
                  className="min-h-[34px] px-3 rounded-xl bg-[#2c2454] text-[#fff3a6] text-xs font-bold shrink-0"
                >
                  Putar
                </button>
              </div>
              {linkError && (
                <p className="text-[10px] font-bold text-[#a32555]">
                  {linkError}
                </p>
              )}
              <div className="flex items-center justify-between text-[10px] font-bold">
                {musicState.customEmbedUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      updateMusicState({ presetId: 'viral-id' });
                      setShowCustomInput(false);
                    }}
                    className="text-[#c4366b] inline-flex items-center gap-1 hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Kembali ke Viral ID</span>
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setShowCustomInput(false)}
                  className="text-[#665c96] hover:underline"
                >
                  Tutup
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Floating bottom-left pill button matching soft purple swan theme */}
      <button
        type="button"
        onClick={handleToggle}
        className="fixed bottom-5 left-4 sm:left-6 z-40 min-h-[54px] pl-3.5 pr-4 rounded-full bg-gradient-to-r from-[#f3ecff] via-[#e9d8ff] to-[#fbdcf0] hover:brightness-97 text-[#342352] font-display font-bold text-sm flex items-center gap-2 shadow-[0_8px_24px_rgba(94,61,158,0.28)] border-2 border-white transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d6c2f5]"
        aria-label={isOpen ? 'Sembunyikan musik' : 'Putar musik trending'}
        aria-expanded={isOpen}
      >
        <Disc3
          className={`w-5 h-5 text-[#9c3870] ${
            hasActivated ? 'motion-safe:animate-[spin_6s_linear_infinite]' : ''
          }`}
        />
        <span>Musik</span>
      </button>
    </>
  );
};
