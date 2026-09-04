import { usePage } from '@inertiajs/react';

export default function AppLogo() {
    const { name } = usePage().props;

    return (
        <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sky-500/10 p-1">
                <img
                    src="/img/cleanqo.avif"
                    alt="Cleanqo Logo"
                    className="size-7 object-contain"
                />
            </div>
            <div className="flex flex-col text-left">
                <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {name || 'Cleanqo'}
                </span>
            </div>
        </div>
    );
}

export { AppLogo };
