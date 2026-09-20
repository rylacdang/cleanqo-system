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
                        className="border-rose-200 bg-rose-50 text-[10px] text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
                    >
                        <ShieldAlert className="mr-1 size-3" />
                        Admin
                    </Badge>
                );
            case 'staff':
                return (
                    <Badge
                        variant="outline"
                        className="border-sky-200 bg-sky-50 text-[10px] text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-400"
                    >
                        <UserCheck className="mr-1 size-3" />
                        Staff
                    </Badge>
                );
            default:
                return (
                    <Badge
                        variant="outline"
                        className="border-slate-200 bg-slate-50 text-[10px] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                    >
                        <UserIcon className="mr-1 size-3" />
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
                    className={`size-9 rounded-xl text-[#01B5E5] transition-all hover:bg-[#01B5E5]/10 hover:text-[#01B5E5] ${className}`}
                    title="Start new conversation"
                >
                    <Plus className="size-4.5" />
                    <span className="sr-only">New Conversation</span>
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                        New Conversation
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-500">
                        Choose a customer or staff member to start messaging.
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-2 space-y-3">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                            type="text"
                            placeholder="Search by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-10 rounded-xl border-slate-200/80 bg-slate-50/70 pl-9 dark:border-slate-800 dark:bg-slate-900"
                        />
                    </div>

                    <div className="flex gap-1.5">
                        {(['all', 'staff', 'customer'] as const).map((role) => (
                            <button
                                key={role}
                                type="button"
                                onClick={() => setSelectedRole(role)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-all ${
                                    selectedRole === role
                                        ? 'bg-[#01B5E5] text-white shadow-xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                            >
                                {role}
                            </button>
                        ))}
                    </div>

                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 dark:divide-slate-800/80 dark:border-slate-800/80">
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
                                    className="flex w-full items-center justify-between p-3 text-left transition-colors hover:bg-slate-50 disabled:opacity-50 dark:hover:bg-slate-800/60"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#01B5E5]/10 text-xs font-bold text-[#01B5E5]">
                                            {user.name
                                                .split(' ')
                                                .map((n) => n[0])
                                                .slice(0, 2)
                                                .join('')
                                                .toUpperCase()}
                                        </div>
                                        <div>
                                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                                                {user.name}
                                            </div>
                                            <div className="text-[11px] text-slate-400">
                                                {user.email}
                                            </div>
                                        </div>
                                    </div>

                                    <div>{getRoleBadge(user.role)}</div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
