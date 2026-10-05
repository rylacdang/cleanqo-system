import { useMemo, useRef, useState, KeyboardEvent, ChangeEvent } from 'react';
import { gooeyToast } from 'goey-toast';
import {
    Paperclip,
    Send,
    Smile,
    ThumbsUp,
    X,
    FileText,
    Image as ImageIcon,
} from 'lucide-react';
import emojiData from 'emojibase-data/en/compact.json';
import emojiMetadata from 'emojibase-data/meta/groups.json';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { sendChatMessage } from '@/lib/chat-api';
import { ChatMessage } from '@/types/chat';

const EMOJI_CATEGORIES = [
    { title: 'Smileys', groups: ['smileys-emotion'] },
    { title: 'People', groups: ['people-body'] },
    { title: 'Nature', groups: ['animals-nature'] },
    { title: 'Food', groups: ['food-drink'] },
    { title: 'Travel & activities', groups: ['travel-places', 'activities'] },
    { title: 'Objects', groups: ['objects'] },
    { title: 'Symbols', groups: ['symbols'] },
    { title: 'Flags', groups: ['flags'] },
].map((category) => ({
    title: category.title,
    emojis: emojiData.filter(
        (emoji) =>
            emoji.group != null &&
            category.groups.includes(emojiMetadata.groups[emoji.group]),
    ),
}));

const ALL_EMOJIS = EMOJI_CATEGORIES.flatMap((category) => category.emojis);
const EMOJI_COLUMNS = 8;
const EMOJI_ROW_HEIGHT = 36;
const EMOJI_VIEWPORT_HEIGHT = 224;
const EMOJI_OVERSCAN_ROWS = 2;

interface ChatInputProps {
    onTypingChange?: (text: string) => void;
    onStopTyping?: () => void;
    conversationId: number;
    onMessageSent?: (message: ChatMessage) => void;
    className?: string;
}

export function ChatInput({
    onTypingChange,
    onStopTyping,
    conversationId,
    onMessageSent,
    className = '',
}: ChatInputProps) {
    const [body, setBody] = useState('');
    const [attachment, setAttachment] = useState<File | null>(null);
    const [attachmentPreview, setAttachmentPreview] = useState<string | null>(
        null,
    );
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEmojiOpen, setIsEmojiOpen] = useState(false);
    const [emojiCategory, setEmojiCategory] = useState(0);
    const [emojiSearch, setEmojiSearch] = useState('');
    const [emojiScrollTop, setEmojiScrollTop] = useState(0);
    const emojiScrollRef = useRef<HTMLDivElement>(null);
    const submittingRef = useRef(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            alert('File size exceeds the 10MB limit.');
            return;
        }

        setAttachment(file);

        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = () => setAttachmentPreview(reader.result as string);
            reader.readAsDataURL(file);
        } else {
            setAttachmentPreview(null);
        }
    };

    const handleRemoveAttachment = () => {
        setAttachment(null);
        setAttachmentPreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSend = async (sendLike = false) => {
        const trimmedBody = sendLike ? '👍' : body.trim();
        const sentAttachment = sendLike ? null : attachment;
        const sentPreview = attachmentPreview;
        if (!trimmedBody && !sentAttachment) return;
        if (submittingRef.current) return;

        submittingRef.current = true;
        setIsSubmitting(true);
        onStopTyping?.();
        setBody('');
        handleRemoveAttachment();
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.focus();
        }

        try {
            const message = await sendChatMessage(
                conversationId,
                trimmedBody,
                sentAttachment,
            );
            onMessageSent?.(message);
        } catch (err) {
            if (!sendLike) {
                setBody((draft) =>
                    draft ? `${trimmedBody}\n${draft}` : trimmedBody,
                );
                setAttachment(sentAttachment);
                setAttachmentPreview(sentPreview);
            }
            gooeyToast.error('Message not sent', {
                description:
                    err instanceof Error ? err.message : 'Please try again.',
            });
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            void handleSend();
        }
    };

    const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setBody(e.target.value);
        onTypingChange?.(e.target.value);
        // Auto-expand textarea
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.min(
                textareaRef.current.scrollHeight,
                120,
            )}px`;
        }
    };

    const handleEmojiSelect = (emoji: string) => {
        const input = textareaRef.current;
        const start = input?.selectionStart ?? body.length;
        const end = input?.selectionEnd ?? body.length;
        const updatedBody = `${body.slice(0, start)}${emoji}${body.slice(end)}`;

        setBody(updatedBody);
        onTypingChange?.(updatedBody);
        requestAnimationFrame(() => {
            input?.focus();
            input?.setSelectionRange(
                start + emoji.length,
                start + emoji.length,
            );
            if (input) {
                input.style.height = 'auto';
                input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
            }
        });
    };

    const hasContent = Boolean(body.trim() || attachment);
    const search = emojiSearch.trim().toLowerCase();
    const visibleEmojis = useMemo(
        () =>
            search
                ? ALL_EMOJIS.filter(
                      (emoji) =>
                          emoji.label.toLowerCase().includes(search) ||
                          emoji.tags?.some((tag) =>
                              tag.toLowerCase().includes(search),
                          ),
                  )
                : EMOJI_CATEGORIES[emojiCategory].emojis,
        [search, emojiCategory],
    );
    const rowCount = Math.ceil(visibleEmojis.length / EMOJI_COLUMNS);
    const firstRow = Math.min(
        Math.max(0, rowCount - 1),
        Math.max(
            0,
            Math.floor(emojiScrollTop / EMOJI_ROW_HEIGHT) - EMOJI_OVERSCAN_ROWS,
        ),
    );
    const lastRow = Math.min(
        rowCount,
        Math.ceil((emojiScrollTop + EMOJI_VIEWPORT_HEIGHT) / EMOJI_ROW_HEIGHT) +
            EMOJI_OVERSCAN_ROWS,
    );
    const renderedEmojis = visibleEmojis.slice(
        firstRow * EMOJI_COLUMNS,
        lastRow * EMOJI_COLUMNS,
    );

    const resetEmojiScroll = () => {
        setEmojiScrollTop(0);
        if (emojiScrollRef.current) emojiScrollRef.current.scrollTop = 0;
    };

    return (
        <div
            className={`z-10 shrink-0 border-t border-slate-100 bg-white p-2.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900 ${className}`}
        >
            {/* Attachment preview chip */}
            {attachment && (
                <div className="mb-2 flex items-center gap-1.5 sm:mb-2.5 sm:gap-2">
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] text-slate-700 sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs dark:bg-slate-800 dark:text-slate-200">
                        {attachmentPreview ? (
                            <img
                                src={attachmentPreview}
                                alt="Attachment preview"
                                className="size-7 rounded-md object-cover sm:size-8 sm:rounded-lg"
                            />
                        ) : attachment.type.startsWith('image/') ? (
                            <ImageIcon className="size-3.5 text-[#01B5E5] sm:size-4" />
                        ) : (
                            <FileText className="size-3.5 text-slate-500 sm:size-4" />
                        )}

                        <div className="flex flex-col">
                            <span className="max-w-[140px] truncate font-medium sm:max-w-[200px]">
                                {attachment.name}
                            </span>
                            <span className="text-[9px] text-slate-400 sm:text-[10px]">
                                {(attachment.size / (1024 * 1024)).toFixed(2)}{' '}
                                MB
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={handleRemoveAttachment}
                            className="ml-1 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 sm:p-1 dark:hover:bg-slate-700"
                        >
                            <X className="size-3 sm:size-3.5" />
                        </button>
                    </div>
                </div>
            )}

            {/* Input Bar Capsule */}
            <div className="flex items-end gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-1.5 transition-all focus-within:border-[#01B5E5]/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#01B5E5]/20 sm:gap-2 sm:rounded-2xl sm:p-2 dark:border-slate-800 dark:bg-slate-950 dark:focus-within:border-[#01B5E5]/60 dark:focus-within:bg-slate-900">
                {/* Hidden File Input */}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                />

                {/* Attachment Button */}
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700 sm:size-9 sm:rounded-xl dark:hover:bg-slate-800"
                    title="Attach image or document (Max 10MB)"
                >
                    <Paperclip className="size-4 sm:size-4.5" />
                    <span className="sr-only">Attach File</span>
                </button>

                {/* Auto-resizing Text Input */}
                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={body}
                    onChange={handleTextChange}
                    onBlur={onStopTyping}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your message..."
                    className="max-h-32 flex-1 resize-none bg-transparent px-1 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none sm:py-2 sm:text-sm dark:text-white"
                />

                <Popover
                    open={isEmojiOpen}
                    onOpenChange={(open) => {
                        setIsEmojiOpen(open);
                        if (open) resetEmojiScroll();
                    }}
                >
                    <PopoverTrigger asChild>
                        <button
                            type="button"
                            aria-label="Choose an emoji"
                            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#01B5E5] hover:bg-sky-50 sm:size-9 dark:hover:bg-slate-800"
                        >
                            <Smile className="size-5" />
                        </button>
                    </PopoverTrigger>
                    <PopoverContent
                        side="top"
                        align="end"
                        className="w-80 max-w-[calc(100vw-2rem)] p-3"
                        style={{ animation: 'none' }}
                        onInteractOutside={(event) => {
                            if (event.target === textareaRef.current)
                                event.preventDefault();
                        }}
                        onCloseAutoFocus={(event) => {
                            event.preventDefault();
                            textareaRef.current?.focus();
                        }}
                    >
                        <div className="mb-2 flex items-center gap-2">
                            <input
                                value={emojiSearch}
                                onChange={(event) => {
                                    setEmojiSearch(event.target.value);
                                    resetEmojiScroll();
                                }}
                                placeholder="Search emojis"
                                aria-label="Search emojis"
                                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#01B5E5] dark:border-slate-700"
                            />
                            <button
                                type="button"
                                onClick={() => setIsEmojiOpen(false)}
                                aria-label="Close emoji picker"
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                        <div
                            className="mb-2 flex gap-1 overflow-x-auto pb-1"
                            role="group"
                            aria-label="Emoji categories"
                        >
                            {EMOJI_CATEGORIES.map((category, index) => (
                                <button
                                    key={category.title}
                                    type="button"
                                    aria-pressed={emojiCategory === index}
                                    onClick={() => {
                                        setEmojiCategory(index);
                                        setEmojiSearch('');
                                        resetEmojiScroll();
                                    }}
                                    className={`shrink-0 rounded-full px-2.5 py-1.5 text-xs font-medium ${emojiCategory === index ? 'bg-sky-50 text-[#01B5E5] dark:bg-sky-950' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                >
                                    {category.title}
                                </button>
                            ))}
                        </div>
                        <div
                            ref={emojiScrollRef}
                            className="h-56 overflow-y-auto overscroll-contain"
                            onScroll={(event) =>
                                setEmojiScrollTop(event.currentTarget.scrollTop)
                            }
                        >
                            <div
                                className="grid grid-cols-8"
                                style={{
                                    paddingTop: firstRow * EMOJI_ROW_HEIGHT,
                                    paddingBottom:
                                        (rowCount - lastRow) * EMOJI_ROW_HEIGHT,
                                }}
                            >
                                {renderedEmojis.map((emoji) => (
                                    <button
                                        key={emoji.hexcode}
                                        type="button"
                                        aria-label={emoji.label}
                                        title={emoji.label}
                                        onClick={() =>
                                            handleEmojiSelect(emoji.unicode)
                                        }
                                        className="flex h-9 items-center justify-center rounded-lg text-2xl hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        {emoji.unicode}
                                    </button>
                                ))}
                            </div>
                            {visibleEmojis.length === 0 && (
                                <p className="py-8 text-center text-sm text-slate-400">
                                    No emojis found.
                                </p>
                            )}
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Send Button */}
                <Button
                    type="button"
                    size="icon"
                    onClick={() => void handleSend(!hasContent)}
                    disabled={isSubmitting}
                    className={`size-8 shrink-0 rounded-lg transition-all sm:size-9 sm:rounded-xl ${
                        !hasContent
                            ? 'bg-transparent text-[#01B5E5] hover:bg-sky-50 dark:hover:bg-slate-800'
                            : 'bg-[#01B5E5] text-white shadow-xs hover:bg-[#01B5E5]/90'
                    }`}
                >
                    {hasContent ? (
                        <Send className="size-3.5 sm:size-4" />
                    ) : (
                        <ThumbsUp className="size-5" />
                    )}
                    <span className="sr-only">
                        {hasContent ? 'Send Message' : 'Send a like'}
                    </span>
                </Button>
            </div>
        </div>
    );
}
