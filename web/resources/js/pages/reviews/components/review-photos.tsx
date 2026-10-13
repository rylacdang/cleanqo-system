import { ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { BookingReviewImage } from '@/types/review';

function PhotoImage({
    photo,
    full = false,
}: {
    photo: BookingReviewImage;
    full?: boolean;
}) {
    const [failed, setFailed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [attempt, setAttempt] = useState(0);

    return (
        <div
            className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 ${full ? 'h-[65vh] w-full' : 'size-16'}`}
        >
            {failed ? (
                <div className="flex flex-col items-center gap-3 text-slate-400">
                    <ImageIcon className="size-5" />
                    {full && (
                        <>
                            <p className="text-sm">Could not load photo</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setFailed(false);
                                    setLoading(true);
                                    setAttempt((value) => value + 1);
                                }}
                                className="rounded-lg px-4 py-2 text-sm font-semibold text-[#01B5E5] hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-[#01B5E5] dark:hover:bg-sky-950"
                            >
                                Retry
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <img
                    key={attempt}
                    src={photo.url}
                    alt="Customer review photo"
                    loading={full ? 'eager' : 'lazy'}
                    onLoad={() => setLoading(false)}
                    onError={() => {
                        setFailed(true);
                        setLoading(false);
                    }}
                    className={`h-full w-full ${full ? 'object-contain' : 'object-cover'}`}
                />
            )}
            {loading && !failed && (
                <span
                    aria-label="Loading photo"
                    className="pointer-events-none absolute size-5 animate-spin rounded-full border-2 border-slate-300 border-t-[#01B5E5] motion-reduce:animate-none"
                />
            )}
        </div>
    );
}

export default function ReviewPhotos({
    images,
}: {
    images: BookingReviewImage[];
}) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const lastTrigger = useRef<HTMLButtonElement | null>(null);
    const index = images.findIndex((image) => image.id === selectedId);
    const selected = images[index];
    if (images.length === 0) return null;

    return (
        <Dialog open={open && Boolean(selected)} onOpenChange={setOpen}>
            <div className="mt-3 flex gap-2 overflow-x-auto py-1">
                {images.map((photo, position) => (
                    <button
                        key={photo.id}
                        type="button"
                        aria-label={`View review photo ${position + 1}`}
                        onClick={(event) => {
                            lastTrigger.current = event.currentTarget;
                            setSelectedId(photo.id);
                            setOpen(true);
                        }}
                        className="shrink-0 overflow-hidden rounded-xl border border-slate-200 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#01B5E5] dark:border-slate-700"
                    >
                        <PhotoImage photo={photo} />
                    </button>
                ))}
            </div>
            <DialogContent
                aria-describedby={undefined}
                className="rounded-2xl p-4 sm:max-w-3xl"
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    lastTrigger.current?.focus();
                }}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowLeft' && index > 0) {
                        event.preventDefault();
                        setSelectedId(images[index - 1].id);
                    }
                    if (
                        event.key === 'ArrowRight' &&
                        index < images.length - 1
                    ) {
                        event.preventDefault();
                        setSelectedId(images[index + 1].id);
                    }
                }}
            >
                <DialogTitle className="pr-10 text-sm">
                    Review photo {index + 1} of {images.length}
                </DialogTitle>
                {selected && (
                    <PhotoImage key={selected.id} photo={selected} full />
                )}
                {images.length > 1 && (
                    <div className="flex justify-between">
                        <button
                            type="button"
                            aria-label="Previous photo"
                            disabled={index === 0}
                            onClick={() => setSelectedId(images[index - 1].id)}
                            className="flex size-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#01B5E5] disabled:opacity-30 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <ChevronLeft className="size-5" />
                        </button>
                        <button
                            type="button"
                            aria-label="Next photo"
                            disabled={index === images.length - 1}
                            onClick={() => setSelectedId(images[index + 1].id)}
                            className="flex size-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#01B5E5] disabled:opacity-30 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                            <ChevronRight className="size-5" />
                        </button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
