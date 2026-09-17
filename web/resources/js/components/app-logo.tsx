import { usePage } from '@inertiajs/react';

interface AppLogoProps {
    className?: string;
    iconClassName?: string;
    textClassName?: string;
    showBg?: boolean;
}

export default function AppLogo({
    className = 'flex items-center gap-2.5',
    iconClassName = 'size-8.5 sm:size-9 object-contain',
    textClassName = 'text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white',
    showBg = false,
}: AppLogoProps = {}) {
    const { name } = usePage().props;

    return (
        <div className={className}>
            {showBg ? (
                <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sky-500/10 p-1">
                    <img
                        src="/img/cleanqo.avif"
                        alt="Cleanqo Logo"
                        className="size-7 object-contain"
                    />
                </div>
            ) : (
                <img
                    src="/img/cleanqo.avif"
                    alt="Cleanqo Logo"
                    className={`shrink-0 ${iconClassName}`}
                />
            )}
            <div className="flex flex-col text-left">
                <span className={textClassName}>{name || 'Cleanqo'}</span>
            </div>
        </div>
    );
}

export { AppLogo };
