import { useState } from 'react';
import { router } from '@inertiajs/react';
import { gooeyToast } from 'goey-toast';
import {
    Plus,
    Search,
    UserCheck,
    User as UserIcon,
    ShieldAlert,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { startConversation } from '@/lib/chat-api';
import { show as showChat } from '@/routes/chat';
import { ChatParticipant } from '@/types/chat';

interface NewChatDialogProps {
    users?: ChatParticipant[];
    className?: string;
}

export function NewChatDialog({ users = [], className }: NewChatDialogProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedRole, setSelectedRole] = useState<
        'all' | 'staff' | 'customer' | 'admin'
    >('all');
    const [loadingUserId, setLoadingUserId] = useState<number | null>(null);

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase());
        const matchesRole =
            selectedRole === 'all' || user.role === selectedRole;
        return matchesSearch && matchesRole;
    });

    const handleSelectUser = async (userId: number) => {
        setLoadingUserId(userId);
        try {
            const conversation = await startConversation(userId);
            setOpen(false);
            router.visit(showChat.get(conversation.id));
        } catch (err) {
            gooeyToast.error('Could not start conversation', {
                description:
                    err instanceof Error ? err.message : 'Please try again.',
            });
        } finally {
            setLoadingUserId(null);
        }
    };

    const getRoleBadge = (role?: string) => {
        switch (role) {
            case 'admin':
                return (
                    <Badge
                        variant="outline"
                        className="gap-0.5 border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 sm:gap-1 sm:px-2 sm:text-[10px] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400 [&>svg]:size-2.5 sm:[&>svg]:size-3"
                    >
                        <ShieldAlert className="size-2.5 sm:size-3" />
                        Admin
                    </Badge>
                );
            case 'staff':
                return (
                    <Badge
                        variant="outline"
                        className="gap-0.5 border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold text-sky-700 sm:gap-1 sm:px-2 sm:text-[10px] dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-400 [&>svg]:size-2.5 sm:[&>svg]:size-3"
                    >
                        <UserCheck className="size-2.5 sm:size-3" />
                        Staff
                    </Badge>
                );
            default:
                return (
                    <Badge
                        variant="outline"
                        className="gap-0.5 border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-bold text-slate-700 sm:gap-1 sm:px-2 sm:text-[10px] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 [&>svg]:size-2.5 sm:[&>svg]:size-3"
                    >
                        <UserIcon className="size-2.5 sm:size-3" />
                        Customer
                    </Badge>
                );
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    size="icon"
                    variant="ghost"
                    className={`size-8.5 rounded-lg text-[#01B5E5] transition-all hover:bg-[#01B5E5]/10 hover:text-[#01B5E5] sm:size-9 sm:rounded-xl ${className}`}
                    title="Start new conversation"
                >
                    <Plus className="size-4 sm:size-4.5" />
                    <span className="sr-only">New Conversation</span>
                </Button>
            </DialogTrigger>

            <DialogContent className="w-[94vw] max-w-md rounded-2xl p-4 sm:rounded-3xl sm:p-6">
                <DialogHeader>
                    <DialogTitle className="text-base font-black tracking-tight text-slate-900 sm:text-lg dark:text-white">
                        New Conversation
                    </DialogTitle>
                    <DialogDescription className="text-[11px] text-slate-500 sm:text-xs">
                        Choose a customer or staff member to start messaging.
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-2 space-y-2.5 sm:space-y-3">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400 sm:left-3 sm:size-4" />
                        <Input
                            type="text"
                            placeholder="Search by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-9 rounded-xl border-slate-200/80 bg-slate-50/70 pl-8.5 text-xs focus-visible:ring-[#01B5E5]/30 sm:h-10 sm:pl-9 sm:text-sm dark:border-slate-800 dark:bg-slate-900"
                        />
                    </div>

                    <div className="flex gap-1 sm:gap-1.5">
                        {(['all', 'staff', 'customer'] as const).map((role) => (
                            <button
                                key={role}
                                type="button"
                                onClick={() => setSelectedRole(role)}
                                className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold capitalize transition-all sm:px-2.5 sm:py-1 sm:text-xs ${
                                    selectedRole === role
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                            >
                                {role}
                            </button>
                        ))}
                    </div>

                    <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 sm:max-h-72 dark:divide-slate-800/80 dark:border-slate-800/80">
                        {filteredUsers.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-500">
                                No contacts found matching your search.
                            </div>
                        ) : (
                            filteredUsers.map((user) => (
                                <button
                                    key={user.id}
                                    type="button"
                                    onClick={() => handleSelectUser(user.id)}
                                    disabled={loadingUserId === user.id}
                                    className="flex w-full items-center justify-between p-2.5 text-left transition-colors hover:bg-slate-50 disabled:opacity-50 sm:p-3 dark:hover:bg-slate-800/60"
                                >
                                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#01B5E5]/10 text-[11px] font-bold text-[#01B5E5] sm:size-9 sm:text-xs">
                                            {user.name
                                                .split(' ')
                                                .map((n) => n[0])
                                                .slice(0, 2)
                                                .join('')
                                                .toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                                {user.name}
                                            </div>
                                            <div className="truncate text-[10px] text-slate-400 sm:text-[11px]">
                                                {user.email}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0">
                                        {getRoleBadge(user.role)}
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
