import { isValidElement, type ComponentType, type ReactNode } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export interface BaseModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title?: ReactNode;
    description?: ReactNode;
    icon?: ComponentType<{ className?: string }> | ReactNode;
    iconClassName?: string;
    children: ReactNode;
    footer?: ReactNode;
    footerClassName?: string;
    className?: string;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
    onSubmit?: (e: React.FormEvent) => void;
}

const maxWidthMap = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-xl',
    '2xl': 'sm:max-w-2xl',
    '3xl': 'sm:max-w-3xl',
    '4xl': 'sm:max-w-4xl',
};

export default function BaseModal({
    open,
    onOpenChange,
    title,
    description,
    icon: Icon,
    iconClassName,
    children,
    footer,
    footerClassName,
    className,
    maxWidth = 'md',
    onSubmit,
}: BaseModalProps) {
    const renderIcon = () => {
        if (!Icon) return null;

        if (isValidElement(Icon)) {
            return Icon;
        }

        const IconComponent = Icon as ComponentType<{ className?: string }>;
        return (
            <div
                className={cn(
                    'flex size-8 items-center justify-center rounded-xl bg-sky-500/10 text-[#01B5E5] sm:size-10 sm:rounded-2xl',
                    iconClassName,
                )}
            >
                <IconComponent className="size-4 sm:size-5" />
            </div>
        );
    };

    const modalBody = (
        <>
            <div className="flex-1 overflow-y-auto px-4 pt-0 pb-4 sm:px-6 sm:pb-6">
                {children}
            </div>

            {footer && (
                <DialogFooter
                    className={cn(
                        'shrink-0 border-t border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-3.5 dark:border-slate-800/80 dark:bg-slate-900',
                        footerClassName,
                    )}
                >
                    {footer}
                </DialogFooter>
            )}
        </>
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={cn(
                    'flex max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-0 shadow-xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900',
                    maxWidthMap[maxWidth],
                    className,
                )}
            >
                {(title || description || Icon) && (
                    <DialogHeader className="shrink-0 gap-1 p-4 pr-10 pb-2 text-left sm:p-6 sm:pr-6 sm:pb-2">
                        {renderIcon()}
                        {title && (
                            <DialogTitle className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                                {title}
                            </DialogTitle>
                        )}
                        {description && (
                            <DialogDescription className="text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
                                {description}
                            </DialogDescription>
                        )}
                    </DialogHeader>
                )}

                {onSubmit ? (
                    <form
                        onSubmit={onSubmit}
                        className="flex min-h-0 flex-1 flex-col overflow-hidden"
                    >
                        {modalBody}
                    </form>
                ) : (
                    modalBody
                )}
            </DialogContent>
        </Dialog>
    );
}
