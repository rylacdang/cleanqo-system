import { useRef, useState, KeyboardEvent, ChangeEvent } from 'react';
import { gooeyToast } from 'goey-toast';
import { Paperclip, Send, X, FileText, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sendChatMessage } from '@/lib/chat-api';
import { ChatMessage } from '@/types/chat';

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

    const handleSend = async () => {
        const trimmedBody = body.trim();
        if (!trimmedBody && !attachment) return;
        if (isSubmitting) return;

        setIsSubmitting(true);
        onStopTyping?.();

        try {
            const message = await sendChatMessage(
                conversationId,
                trimmedBody,
                attachment,
            );
            onMessageSent?.(message);
            setBody('');
            handleRemoveAttachment();
            if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
            }
        } catch (err) {
            gooeyToast.error('Message not sent', {
                description:
                    err instanceof Error ? err.message : 'Please try again.',
            });
        } finally {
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

    const isSendDisabled = (!body.trim() && !attachment) || isSubmitting;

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
                    disabled={isSubmitting}
                    className="max-h-32 flex-1 resize-none bg-transparent px-1 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none sm:py-2 sm:text-sm dark:text-white"
                />

                {/* Send Button */}
                <Button
                    type="button"
                    size="icon"
                    onClick={handleSend}
                    disabled={isSendDisabled}
                    className={`size-8 shrink-0 rounded-lg transition-all sm:size-9 sm:rounded-xl ${
                        isSendDisabled
                            ? 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
                            : 'bg-[#01B5E5] text-white shadow-xs hover:bg-[#01B5E5]/90'
                    }`}
                >
                    <Send className="size-3.5 sm:size-4" />
                    <span className="sr-only">Send Message</span>
                </Button>
            </div>
        </div>
    );
}
