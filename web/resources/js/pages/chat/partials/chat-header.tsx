import { useConnectionStatus } from '@laravel/echo-react';
import {
    ShieldAlert,
    UserCheck,
    User as UserIcon,
    Wifi,
    WifiOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ChatParticipant } from '@/types/chat';

interface ChatHeaderProps {
    participant: ChatParticipant | null;
    className?: string;
}

export function ChatHeader({ participant, className = '' }: ChatHeaderProps) {
    const status = useConnectionStatus();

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
                    <Badge
                        variant="outline"
                        className="border-rose-200 bg-rose-50 py-0.5 text-[10px] text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
                    >
                        <ShieldAlert className="mr-1 size-3" />
                        {label || 'Admin'}
                    </Badge>
                );
            case 'staff':
                return (
                    <Badge
                        variant="outline"
                        className="border-sky-200 bg-sky-50 py-0.5 text-[10px] text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-400"
                    >
                        <UserCheck className="mr-1 size-3" />
                        {label || 'Staff Member'}
                    </Badge>
                );
            default:
                return (
                    <Badge
                        variant="outline"
                        className="border-slate-200 bg-slate-50 py-0.5 text-[10px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                    >
                        <UserIcon className="mr-1 size-3" />
                        {label || 'Customer'}
                    </Badge>
                );
        }
    };

    const isConnected = status === 'connected';

    return (
        <div
            className={`flex items-center justify-between border-b border-slate-100 bg-white/90 px-6 py-3.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 ${className}`}
        >
            <div className="flex items-center gap-3.5">
                <div className="relative">
                    <div className="flex size-10 items-center justify-center rounded-full bg-[#01B5E5]/10 text-xs font-black text-[#01B5E5] shadow-2xs">
                        {initials}
                    </div>
                    <span
                        className={`absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                            isConnected ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={
                            isConnected
                                ? 'Live WebSocket Connected'
                                : 'Connecting...'
                        }
                    />
                </div>

                <div>
                    <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {participant?.name || 'Cleanqo User'}
                        </h3>
                        {getRoleBadge(
                            participant?.role,
                            participant?.role_label,
                        )}
                    </div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {participant?.email}
                    </p>
                </div>
            </div>

            {/* Connection Indicator */}
            <div className="flex items-center gap-2">
                <div
                    className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all ${
                        isConnected
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                    }`}
                >
                    {isConnected ? (
                        <>
                            <Wifi className="size-3 text-emerald-600 dark:text-emerald-400" />
                            <span>Live</span>
                        </>
                    ) : (
                        <>
                            <WifiOff className="size-3 text-amber-600 dark:text-amber-400" />
                            <span className="capitalize">{status}</span>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
