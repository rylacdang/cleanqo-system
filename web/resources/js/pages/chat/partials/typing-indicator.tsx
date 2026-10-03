import { ChatParticipant } from '@/types/chat';

export function TypingIndicator({
    participant,
}: {
    participant: ChatParticipant | null;
}) {
    const name = participant?.name || 'User';
    const initials = name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <div
            role="status"
            aria-label={`${name} is typing`}
            className="flex items-end gap-2.5"
        >
            <div
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-black text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
                {initials}
            </div>
            <div
                aria-hidden="true"
                className="flex h-10 items-center gap-1.5 rounded-2xl rounded-bl-xs bg-slate-200/80 px-4 dark:bg-slate-800"
            >
                {[0, 1, 2].map((dot) => (
                    <span
                        key={dot}
                        className="chat-typing-dot size-2 rounded-full bg-slate-500 dark:bg-slate-400"
                        style={{ animationDelay: `${dot * 160}ms` }}
                    />
                ))}
            </div>
        </div>
    );
}
