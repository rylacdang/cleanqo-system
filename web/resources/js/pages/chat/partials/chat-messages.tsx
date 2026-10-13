import { useEffect, useRef, useState } from 'react';
import { gooeyToast } from 'goey-toast';
import {
    Check,
    CheckCheck,
    Download,
    FileText,
    Image as ImageIcon,
    Trash2,
    X,
} from 'lucide-react';
import { deleteChatMessage } from '@/lib/chat-api';
import { ChatMessage, ChatParticipant } from '@/types/chat';
import { TypingIndicator } from './typing-indicator';
import { ChatAudio } from './chat-audio';

interface ChatMessagesProps {
    isTyping?: boolean;
    messages: ChatMessage[];
    currentUserId: number;
    otherUser: ChatParticipant | null;
    onMessageDeleted?: (messageId: number) => void;
    className?: string;
}

export function ChatMessages({
    isTyping = false,
    messages,
    currentUserId,
    otherUser,
    onMessageDeleted,
    className = '',
}: ChatMessagesProps) {
    const scrollBottomRef = useRef<HTMLDivElement>(null);
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    // Auto scroll to bottom when messages update
    useEffect(() => {
        scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    const formatTime = (dateString?: string | null) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDateDivider = (dateString?: string | null) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();

        const isToday =
            date.getDate() === now.getDate() &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear();

        if (isToday) return 'Today';

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const isYesterday =
            date.getDate() === yesterday.getDate() &&
            date.getMonth() === yesterday.getMonth() &&
            date.getFullYear() === yesterday.getFullYear();

        if (isYesterday) return 'Yesterday';

        return date.toLocaleDateString([], {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year:
                date.getFullYear() !== now.getFullYear()
                    ? 'numeric'
                    : undefined,
        });
    };

    const formatFileSize = (bytes?: number) => {
        if (!bytes || bytes <= 0) return '';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleDeleteMessage = async (messageId: number) => {
        if (confirm('Are you sure you want to delete this message?')) {
            setDeletingId(messageId);
            try {
                await deleteChatMessage(messageId);
                onMessageDeleted?.(messageId);
            } catch (err) {
                gooeyToast.error('Message not deleted', {
                    description:
                        err instanceof Error
                            ? err.message
                            : 'Please try again.',
                });
            } finally {
                setDeletingId(null);
            }
        }
    };

    // Group messages by date
    const groupedMessages: { date: string; items: ChatMessage[] }[] = [];
    messages.forEach((msg) => {
        const dividerLabel = formatDateDivider(msg.created_at);
        const existingGroup = groupedMessages.find(
            (g) => g.date === dividerLabel,
        );
        if (existingGroup) {
            existingGroup.items.push(msg);
        } else {
            groupedMessages.push({ date: dividerLabel, items: [msg] });
        }
    });

    const otherInitials = otherUser?.name
        ? otherUser.name
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()
        : 'U';

    return (
        <div
            className={`min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-2 sm:px-6 sm:pt-6 ${className}`}
        >
            {messages.length === 0 && !isTyping ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                    <div className="flex size-14 items-center justify-center rounded-2xl bg-[#01B5E5]/10 text-[#01B5E5]">
                        <ImageIcon className="size-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-200">
                        No messages yet
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-400">
                        Say hello to start the conversation! All messages are
                        encrypted and updated in real time.
                    </p>
                </div>
            ) : (
                groupedMessages.map((group) => (
                    <div key={group.date} className="flex flex-col gap-1">
                        {/* Date Divider */}
                        <div className="relative my-4 flex items-center justify-center">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-100 dark:border-slate-800/80" />
                            </div>
                            <span className="relative z-10 rounded-full bg-slate-100/90 px-3 py-0.5 text-[10px] font-bold text-slate-500 backdrop-blur-xs dark:bg-slate-800 dark:text-slate-400">
                                {group.date}
                            </span>
                        </div>

                        {/* Messages in this Date Group */}
                        {group.items.map((msg, itemIndex) => {
                            const isMine = msg.sender.id === currentUserId;
                            const nextMsg = group.items[itemIndex + 1];
                            const previousMsg = group.items[itemIndex - 1];
                            const startsSenderGroup =
                                previousMsg &&
                                previousMsg.sender.id !== msg.sender.id;
                            const isLastInGroup =
                                !nextMsg || nextMsg.sender.id !== msg.sender.id;

                            return (
                                <div
                                    key={msg.id}
                                    className={`group flex items-end gap-2.5 ${startsSenderGroup ? 'mt-2' : ''} ${
                                        isMine ? 'justify-end' : 'justify-start'
                                    }`}
                                >
                                    {/* Avatar only on the last bubble of a sender run */}
                                    {!isMine &&
                                        (isLastInGroup ? (
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-black text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                {otherInitials}
                                            </div>
                                        ) : (
                                            <div
                                                className="size-8 shrink-0"
                                                aria-hidden="true"
                                            />
                                        ))}

                                    {/* Action button for message deletion & Timestamp (revealed on hover) */}
                                    {isMine && (
                                        <div className="flex shrink-0 items-center gap-1.5 self-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDeleteMessage(msg.id)
                                                }
                                                disabled={deletingId === msg.id}
                                                className="flex size-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40"
                                                title="Delete message"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>

                                            <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                                                <span>
                                                    {formatTime(msg.created_at)}
                                                </span>
                                                {msg.is_read ? (
                                                    <CheckCheck className="size-3.5 text-[#01B5E5]" />
                                                ) : (
                                                    <Check className="size-3.5 text-slate-400" />
                                                )}
                                            </span>
                                        </div>
                                    )}

                                    {/* Message Content (Messenger style: standalone image/file, clean text bubble) */}
                                    <div
                                        className={`flex max-w-[82%] flex-col gap-1.5 sm:max-w-[70%] ${
                                            isMine ? 'items-end' : 'items-start'
                                        }`}
                                    >
                                        {/* Standalone Image (Messenger style: no bubble bg, no padding, smoothly rounded) */}
                                        {msg.attachment?.type === 'image' && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewImage(
                                                        msg.attachment!.url,
                                                    )
                                                }
                                                className="group/img relative block overflow-hidden rounded-2xl border border-black/5 bg-slate-100 shadow-2xs transition-all hover:opacity-95 hover:shadow-xs focus:outline-hidden dark:border-white/10 dark:bg-slate-900"
                                                title="Click to view full image"
                                            >
                                                <img
                                                    src={msg.attachment.url}
                                                    alt={msg.attachment.name}
                                                    className="max-h-72 w-auto max-w-full rounded-2xl object-cover transition-transform duration-200 group-hover/img:scale-[1.01] sm:max-h-80"
                                                    loading="lazy"
                                                />
                                            </button>
                                        )}

                                        {msg.attachment?.type === 'audio' && (
                                            <ChatAudio
                                                key={msg.attachment.url}
                                                src={msg.attachment.url}
                                                isMine={isMine}
                                            />
                                        )}
                                        {/* Standalone File Card (Messenger style: dedicated card, no bubble layer) */}
                                        {msg.attachment &&
                                            msg.attachment.type === 'file' && (
                                                <a
                                                    href={msg.attachment.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    download={
                                                        msg.attachment.name
                                                    }
                                                    className="group/file flex max-w-full items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 transition-all hover:border-[#01B5E5]/50 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/90 dark:hover:border-[#01B5E5]/50 dark:hover:bg-slate-800"
                                                    title={`Download ${msg.attachment.name}`}
                                                >
                                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#01B5E5]/10 text-[#01B5E5] transition-colors group-hover/file:bg-[#01B5E5] group-hover/file:text-white dark:bg-[#01B5E5]/20">
                                                        <FileText className="size-5" />
                                                    </div>
                                                    <div className="min-w-0 flex-1 text-left">
                                                        <div className="truncate text-xs font-bold text-slate-800 sm:text-[13px] dark:text-slate-100">
                                                            {
                                                                msg.attachment
                                                                    .name
                                                            }
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 sm:text-[11px]">
                                                            {msg.attachment
                                                                .size ? (
                                                                <span>
                                                                    {formatFileSize(
                                                                        msg
                                                                            .attachment
                                                                            .size,
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <span>
                                                                    Document
                                                                </span>
                                                            )}
                                                            <span>•</span>
                                                            <span className="font-semibold text-[#01B5E5]">
                                                                Click to open
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover/file:bg-[#01B5E5]/10 group-hover/file:text-[#01B5E5] dark:bg-slate-700/60 dark:text-slate-300">
                                                        <Download className="size-4" />
                                                    </div>
                                                </a>
                                            )}

                                        {/* Text Message Bubble (Restored design, rendered only if body is present) */}
                                        {msg.body && (
                                            <div
                                                className={`rounded-2xl px-3 py-2 shadow-2xs ${
                                                    isMine
                                                        ? 'rounded-br-xs bg-[#01B5E5] text-white'
                                                        : 'rounded-bl-xs border border-slate-100 bg-white text-slate-900 dark:border-slate-700/60 dark:bg-slate-800 dark:text-white'
                                                }`}
                                            >
                                                <p className="text-xs leading-5 break-words whitespace-pre-wrap sm:text-[13px]">
                                                    {msg.body}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Timestamp beside the bubble for incoming (revealed on hover) */}
                                    {!isMine && (
                                        <span className="shrink-0 self-center text-[11px] font-medium text-slate-400 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                                            {formatTime(msg.created_at)}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ))
            )}

            {isTyping && (
                <div className="mt-2">
                    <TypingIndicator participant={otherUser} />
                </div>
            )}
            <div ref={scrollBottomRef} />

            {/* Lightbox Image Preview Modal */}
            {previewImage && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
                    onClick={() => setPreviewImage(null)}
                >
                    <button
                        type="button"
                        onClick={() => setPreviewImage(null)}
                        className="absolute top-4 right-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/30"
                        title="Close preview"
                    >
                        <X className="size-5" />
                    </button>
                    <img
                        src={previewImage}
                        alt="Attachment preview"
                        className="max-h-[88vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
}
