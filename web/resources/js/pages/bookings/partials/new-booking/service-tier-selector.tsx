import { Moon, Sparkles, Sun, Waves, Wind, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Label } from '@/components/ui/label';
import { SERVICE_TIERS, type ServiceTypeKey } from '@/types/booking';

interface ServiceTierSelectorProps {
    serviceMode: 'drop_off' | 'self_service';
    selectedServiceType: ServiceTypeKey;
    onModeChange: (mode: 'drop_off' | 'self_service') => void;
    onServiceTypeChange: (type: ServiceTypeKey) => void;
}

export default function ServiceTierSelector({
    serviceMode,
    selectedServiceType,
    onModeChange,
    onServiceTypeChange,
}: ServiceTierSelectorProps) {
    const [isMorningIntake, setIsMorningIntake] = useState(
        () => new Date().getHours() < 12,
    );

    useEffect(() => {
        const refresh = () => setIsMorningIntake(new Date().getHours() < 12);
        const timer = setInterval(refresh, 1000);
        window.addEventListener('focus', refresh);
        return () => {
            clearInterval(timer);
            window.removeEventListener('focus', refresh);
        };
    }, []);

    const turnaroundDisplay = useMemo(() => {
        if (serviceMode === 'self_service') {
            if (selectedServiceType === 'wash') {
                return {
                    icon: Waves,
                    iconColor: 'text-cyan-600',
                    title: 'Wash Only Cycle (~37 mins)',
                };
            }

            if (selectedServiceType === 'dry') {
                return {
                    icon: Wind,
                    iconColor: 'text-amber-600',
                    title: 'Dry Only Cycle (~40 mins)',
                };
            }

            return {
                icon: Zap,
                iconColor: 'text-[#01B5E5]',
                title: 'Immediate While-You-Wait (~77 mins)',
            };
        }

        // Drop-off schedules
        if (isMorningIntake) {
            return {
                icon: Sun,
                iconColor: 'text-amber-500',
                title: 'Same-Day Afternoon Pickup (4:30 PM)',
            };
        }

        return {
            icon: Moon,
            iconColor: 'text-indigo-500',
            title: 'Next-Day Morning Pickup (8:00 AM)',
        };
    }, [serviceMode, selectedServiceType, isMorningIntake]);

    const TurnaroundIcon = turnaroundDisplay.icon;

    return (
        <div className="space-y-3">
            {/* Fulfillment mode segmented tabs */}
            <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Fulfillment Type <span className="text-rose-500">*</span>
                </Label>
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100/80 p-1 dark:bg-slate-800/80">
                    <button
                        type="button"
                        onClick={() => onModeChange('drop_off')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-black transition-all sm:gap-2 sm:px-3 sm:py-2 sm:text-xs ${
                            serviceMode === 'drop_off'
                                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                        }`}
                    >
                        <Sparkles className="size-3.5 text-indigo-500" />
                        <span>Drop-off (Full Service)</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onModeChange('self_service')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-black transition-all sm:gap-2 sm:px-3 sm:py-2 sm:text-xs ${
                            serviceMode === 'self_service'
                                ? 'bg-white text-[#01B5E5] shadow-sm dark:bg-slate-900 dark:text-sky-300'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                        }`}
                    >
                        <Waves className="size-3.5 text-[#01B5E5]" />
                        <span>Self-Service (DIY)</span>
                    </button>
                </div>
            </div>

            {/* Service tier and cycle package */}
            <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {serviceMode === 'drop_off'
                            ? 'Drop-off Service Package'
                            : 'Machine Cycle Option'}{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 sm:text-[11px] dark:text-slate-400">
                        <TurnaroundIcon
                            className={`size-3.5 ${turnaroundDisplay.iconColor}`}
                        />
                        <span>{turnaroundDisplay.title}</span>
                    </div>
                </div>
                <div
                    className={
                        serviceMode === 'drop_off'
                            ? 'grid grid-cols-1 gap-2 sm:grid-cols-2'
                            : 'grid grid-cols-1 gap-2 sm:grid-cols-3'
                    }
                >
                    {(serviceMode === 'drop_off'
                        ? SERVICE_TIERS
                        : SERVICE_TIERS.filter(
                              (t) => t.key !== 'wash_and_dry_and_fold',
                          )
                    ).map((tier) => {
                        const isSelected = selectedServiceType === tier.key;
                        const IconComponent = tier.icon;
                        return (
                            <button
                                key={tier.key}
                                type="button"
                                onClick={() => onServiceTypeChange(tier.key)}
                                className={`flex items-center justify-between gap-2 rounded-xl border p-2 text-left transition-all sm:rounded-2xl sm:p-2.5 ${
                                    isSelected
                                        ? 'border-[#01B5E5] bg-sky-500/5 shadow-xs ring-2 ring-[#01B5E5]/20'
                                        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/60 dark:border-slate-800 dark:bg-slate-800/60'
                                }`}
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <span
                                        className={`flex size-7 shrink-0 items-center justify-center rounded-xl ${tier.badgeBg} ${tier.badgeText}`}
                                    >
                                        <IconComponent className="size-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                        <span className="block truncate text-xs font-black text-slate-900 dark:text-white">
                                            {tier.label}
                                        </span>
                                        <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
                                            {tier.description}
                                        </span>
                                    </div>
                                </div>
                                <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black sm:text-[11px] ${tier.badgeBg} ${tier.badgeText}`}
                                >
                                    ₱{tier.price.toFixed(0)}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
