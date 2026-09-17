import { Banknote, Layers, Zap } from 'lucide-react';
import type {
    PaymentMethodItem,
    ReportData,
    ServiceTierItem,
} from '@/types/report';

interface ReportsServiceMixProps {
    service_modes: ReportData['service_modes'];
    service_tiers: ServiceTierItem[];
    payment_methods: PaymentMethodItem[];
}

export default function ReportsServiceMix({
    service_modes,
    service_tiers,
    payment_methods,
}: ReportsServiceMixProps) {
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Fulfillment Modes */}
            <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                            Fulfillment Modes
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Drop-off service vs. Self-service DIY
                        </p>
                    </div>
                    <span className="flex size-7 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                        <Layers className="size-4" />
                    </span>
                </div>

                <div className="mt-5 space-y-4">
                    {/* Stacked percentage bar */}
                    <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                            style={{
                                width: `${service_modes.drop_off.percentage}%`,
                            }}
                            className="h-full bg-[#01B5E5] transition-all"
                            title={`Drop-off: ${service_modes.drop_off.percentage}%`}
                        />
                        <div
                            style={{
                                width: `${service_modes.self_service.percentage}%`,
                            }}
                            className="h-full bg-amber-500 transition-all"
                            title={`Self-Service: ${service_modes.self_service.percentage}%`}
                        />
                    </div>

                    {/* Drop-off Card */}
                    <div className="rounded-2xl border border-sky-100/70 bg-sky-50/40 p-3 dark:border-sky-900/30 dark:bg-sky-950/20">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="size-2.5 rounded-full bg-[#01B5E5]" />
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {service_modes.drop_off.label}
                                </span>
                            </div>
                            <span className="text-xs font-black text-[#01B5E5]">
                                {service_modes.drop_off.percentage}%
                            </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>
                                {service_modes.drop_off.count} bookings •{' '}
                                {service_modes.drop_off.weight_kg} kg
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">
                                ₱
                                {service_modes.drop_off.revenue.toLocaleString(
                                    'en-PH',
                                    { minimumFractionDigits: 2 },
                                )}
                            </span>
                        </div>
                    </div>

                    {/* Self-service Card */}
                    <div className="rounded-2xl border border-amber-100/70 bg-amber-50/40 p-3 dark:border-amber-900/30 dark:bg-amber-950/20">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="size-2.5 rounded-full bg-amber-500" />
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {service_modes.self_service.label}
                                </span>
                            </div>
                            <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                                {service_modes.self_service.percentage}%
                            </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>
                                {service_modes.self_service.count} bookings •{' '}
                                {service_modes.self_service.weight_kg} kg
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white">
                                ₱
                                {service_modes.self_service.revenue.toLocaleString(
                                    'en-PH',
                                    { minimumFractionDigits: 2 },
                                )}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Service Tier Distribution */}
            <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                            Service Tier Mix
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Breakdown across wash and dry packages
                        </p>
                    </div>
                    <span className="flex size-7 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                        <Zap className="size-4" />
                    </span>
                </div>

                <div className="mt-4 space-y-3">
                    {service_tiers.map((tier) => (
                        <div key={tier.service_type} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-700 dark:text-slate-300">
                                    {tier.label}
                                </span>
                                <span className="font-medium text-slate-500">
                                    {tier.count} orders ({tier.percentage}%)
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <div
                                        style={{
                                            width: `${tier.percentage}%`,
                                        }}
                                        className="h-full rounded-full bg-[#01B5E5]"
                                    />
                                </div>
                                <span className="w-18 text-right text-[11px] font-bold text-slate-900 dark:text-white">
                                    ₱
                                    {tier.revenue.toLocaleString('en-PH', {
                                        minimumFractionDigits: 0,
                                    })}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Payment Gateways / Channels */}
            <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">
                            Payment Channels
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Realized receipts by payment mode
                        </p>
                    </div>
                    <span className="flex size-7 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Banknote className="size-4" />
                    </span>
                </div>

                <div className="mt-5 space-y-3.5">
                    {payment_methods.map((pm) => (
                        <div
                            key={pm.method}
                            className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    {pm.label}
                                </span>
                                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                                    {pm.percentage}%
                                </span>
                            </div>
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700">
                                <div
                                    style={{
                                        width: `${pm.percentage}%`,
                                    }}
                                    className="h-full bg-emerald-500"
                                />
                            </div>
                            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                <span>{pm.count} transactions</span>
                                <span className="font-bold text-slate-900 dark:text-white">
                                    ₱
                                    {pm.total.toLocaleString('en-PH', {
                                        minimumFractionDigits: 2,
                                    })}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
