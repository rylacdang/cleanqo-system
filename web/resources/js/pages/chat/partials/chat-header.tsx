import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { useConnectionStatus } from '@laravel/echo-react';
import {
    ArrowLeft,
    Shield,
    ShieldAlert,
    Sparkles,
    UserCheck,
    WifiOff,
} from 'lucide-react';
import { ChatParticipant } from '@/types/chat';

interface ChatHeaderProps {
    participant: ChatParticipant | null;
    className?: string;
}

export function ChatHeader({ participant, className = '' }: ChatHeaderProps) {
    const status = useConnectionStatus();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const initials = participant?.name
        ? participant.name
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()
        : 'U';

    const getRoleBadge = (role?: string, label?: string) => {
        switch (role) {
            case 'admin':
                return (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-purple-200/80 bg-purple-50/90 px-1.5 py-0.5 text-[9px] font-bold tracking-tight text-purple-700 shadow-2xs sm:px-2.5 sm:text-[10px] dark:border-purple-900/50 dark:bg-purple-950/40 dark:text-purple-300">
                        <ShieldAlert className="size-2.5 text-purple-500 sm:size-3" />
                        {label || 'Store Admin'}
                    </span>
                );
            case 'staff':
                return (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-200/80 bg-sky-50/90 px-1.5 py-0.5 text-[9px] font-bold tracking-tight text-sky-700 shadow-2xs sm:px-2.5 sm:text-[10px] dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300">
                        <UserCheck className="size-2.5 text-[#01B5E5] sm:size-3" />
                        {label || 'Staff Member'}
                    </span>
                );
            default:
                return (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-1.5 py-0.5 text-[9px] font-bold tracking-tight text-emerald-700 shadow-2xs sm:px-2.5 sm:text-[10px] dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Sparkles className="size-2.5 text-emerald-500 sm:size-3" />
                        {label || 'Customer'}
                    </span>
                );
        }
    };

    const isConnected = mounted ? status === 'connected' : true;

    return (
        <div
            className={`relative z-10 flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-xs backdrop-blur-md sm:px-6 sm:py-3.5 dark:border-slate-800/80 dark:bg-slate-900/95 ${className}`}
        >
            <div className="flex min-w-0 items-center gap-2 sm:gap-3.5">
                {/* Mobile Back Button to return to inbox list */}
                <Link
                    href="/chat"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 active:bg-slate-200 md:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title="Back to conversations"
                >
                    <ArrowLeft className="size-4.5" />
                    <span className="sr-only">Back to conversations</span>
                </Link>

                {/* Avatar with previous CleanQo brand tint */}
                <div className="relative shrink-0">
                    {participant?.avatar_url ? (
                        <img
                            src={participant.avatar_url}
                            alt={participant.name}
                            className="size-8.5 rounded-full object-cover shadow-2xs sm:size-10"
                        />
                    ) : (
                        <div className="flex size-8.5 items-center justify-center rounded-full bg-[#01B5E5]/10 text-[11px] font-black text-[#01B5E5] shadow-2xs sm:size-10 sm:text-xs">
                            {initials}
                        </div>
                    )}
                </div>

                {/* Identity & Status Details */}
                <div className="flex min-w-0 flex-col">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <h3 className="truncate text-xs font-bold tracking-tight text-slate-900 sm:text-[15px] dark:text-white">
                            {participant?.name || 'CleanQo User'}
                        </h3>
                        {getRoleBadge(
                            participant?.role,
                            participant?.role_label,
                        )}
                    </div>
                    <p className="truncate text-[10px] text-slate-400 sm:text-[11px] dark:text-slate-500">
                        {participant?.email}
                    </p>
                </div>
            </div>

            {/* Right-Hand Toolbar: Live Status & Verification Shield */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div
                    suppressHydrationWarning
                    className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-2xs transition-all sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${
                        isConnected
                            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300'
                    }`}
                >
                    {isConnected ? (
                        <>
                            <span className="relative flex size-1.5 sm:size-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500 sm:size-2" />
                            </span>
                            <span className="tracking-wide">Live</span>
                        </>
                    ) : (
                        <>
                            <WifiOff className="size-2.5 text-amber-500 sm:size-3" />
                            <span className="capitalize">{status}</span>
                        </>
                    )}
                </div>

                <div className="h-3.5 w-px bg-slate-200 sm:h-5 dark:bg-slate-800" />

                <div
                    className="flex size-7 shrink-0 cursor-default items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 sm:size-8 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                    title="Encrypted real-time conversation"
                >
                    <Shield className="size-3.5 sm:size-4" />
                </div>
            </div>
        </div>
    );
}
