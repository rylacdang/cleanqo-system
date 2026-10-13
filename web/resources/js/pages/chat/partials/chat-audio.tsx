import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, Pause, Play, RotateCcw } from 'lucide-react';
import { gooeyToast } from 'goey-toast';

const WAVEFORM_HEIGHTS = [
    8, 16, 26, 12, 32, 20, 10, 24, 36, 18, 28, 12, 22, 30, 14, 8, 24, 16,
];

function formatTime(seconds: number) {
    const time = Number.isFinite(seconds)
        ? Math.max(0, Math.floor(seconds))
        : 0;
    return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`;
}

export function ChatAudio({ src, isMine }: { src: string; isMine: boolean }) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [playing, setPlaying] = useState(false);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

    useEffect(() => {
        const audio = audioRef.current;
        const pauseWhenHidden = () => {
            if (document.hidden) audio?.pause();
        };
        document.addEventListener('visibilitychange', pauseWhenHidden);
        return () => {
            audio?.pause();
            document.removeEventListener('visibilitychange', pauseWhenHidden);
        };
    }, []);

    const togglePlayback = async () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (!audio.paused) {
            audio.pause();
            return;
        }
        try {
            setLoading(true);
            if (failed) {
                setFailed(false);
                audio.load();
            }
            if (audio.ended) audio.currentTime = 0;
            await audio.play();
        } catch {
            gooeyToast.error('Could not play voice message', {
                description: 'Please try again.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className={`flex w-64 max-w-full items-center gap-2 rounded-[22px] px-2 py-1.5 ${
                isMine
                    ? 'bg-[#01B5E5] text-white'
                    : 'border border-slate-100 bg-white text-slate-600 dark:border-slate-700/60 dark:bg-slate-800 dark:text-slate-200'
            }`}
        >
            <audio
                ref={audioRef}
                src={src}
                preload="metadata"
                className="hidden"
                onLoadedMetadata={(event) => {
                    const value = event.currentTarget.duration;
                    setDuration(Number.isFinite(value) ? value : 0);
                }}
                onDurationChange={(event) => {
                    const value = event.currentTarget.duration;
                    setDuration(Number.isFinite(value) ? value : 0);
                }}
                onTimeUpdate={(event) =>
                    setCurrentTime(event.currentTarget.currentTime)
                }
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onWaiting={() => setLoading(true)}
                onPlaying={() => setLoading(false)}
                onCanPlay={() => setLoading(false)}
                onError={() => {
                    setFailed(true);
                    setLoading(false);
                    setPlaying(false);
                }}
            />
            <button
                type="button"
                aria-label={
                    failed
                        ? 'Retry voice message'
                        : playing
                          ? 'Pause voice message'
                          : 'Play voice message'
                }
                onClick={togglePlayback}
                className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
                {loading ? (
                    <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" />
                ) : failed ? (
                    <RotateCcw className="size-5" />
                ) : playing ? (
                    <Pause className="size-5" fill="currentColor" />
                ) : (
                    <Play className="size-5" fill="currentColor" />
                )}
            </button>
            {failed ? (
                <span role="status" className="flex-1 text-xs">
                    Could not load audio
                </span>
            ) : (
                <div className="relative flex h-9 min-w-0 flex-1 items-center justify-between rounded-sm focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-current">
                    {WAVEFORM_HEIGHTS.map((height, index) => (
                        <span
                            key={index}
                            aria-hidden="true"
                            className="w-[3px] shrink-0 rounded-full bg-current"
                            style={{
                                height,
                                opacity:
                                    progress === 0 ||
                                    index / WAVEFORM_HEIGHTS.length < progress
                                        ? 1
                                        : 0.35,
                            }}
                        />
                    ))}
                    <input
                        type="range"
                        aria-label="Seek voice message"
                        aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
                        min={0}
                        max={duration || 1}
                        step={0.1}
                        value={Math.min(currentTime, duration)}
                        disabled={duration <= 0}
                        onChange={(event) => {
                            const audio = audioRef.current;
                            if (!audio) return;
                            const time = Number(event.target.value);
                            audio.currentTime = time;
                            setCurrentTime(time);
                        }}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
                    />
                </div>
            )}
            <span className="min-w-8 shrink-0 pr-2 text-right text-xs font-semibold tabular-nums">
                {formatTime(
                    playing || currentTime > 0 ? currentTime : duration,
                )}
            </span>
        </div>
    );
}
