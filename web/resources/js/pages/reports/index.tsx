import { Head, router } from '@inertiajs/react';
import { BarChart3, Calendar, Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    exportMethod as reportsExport,
    index as reportsIndex,
} from '@/routes/reports';
import type { ReportData } from '@/types/report';
import CustomDateModal from './partials/custom-date-modal';
import ReportsKpiCards from './partials/reports-kpi-cards';
import ReportsOperationsBento from './partials/reports-operations-bento';
import ReportsServiceMix from './partials/reports-service-mix';
import ReportsTimelineChart from './partials/reports-timeline-chart';

export type {
    FinancialSummary,
    HourlyPeakItem,
    MachineUtilizationItem,
    OperationalMetrics,
    PaymentMethodItem,
    ReportData,
    ReportFilters,
    ServiceModeItem,
    ServiceTierItem,
    StaffPerformanceItem,
    TimelinePoint,
    TopSupplyItem,
} from '@/types/report';

interface ReportsPageProps {
    report: ReportData;
}

export default function ReportsIndex({ report }: ReportsPageProps) {
    const {
        period,
        filters,
        financial,
        operational,
        growth,
        timeline,
        service_modes,
        service_tiers,
        hourly_peak,
        machine_utilization,
        staff_performance,
        top_supplies,
    } = report;

    const [isCustomDateOpen, setIsCustomDateOpen] = useState(false);

    const handlePeriodChange = (newPeriod: string) => {
        if (newPeriod === 'custom') {
            setIsCustomDateOpen(true);
            return;
        }

        router.get(
            reportsIndex.url({
                query: { period: newPeriod },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleApplyCustomDate = (startDate: string, endDate: string) => {
        router.get(
            reportsIndex.url({
                query: {
                    period: 'custom',
                    start_date: startDate,
                    end_date: endDate,
                },
            }),
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleExportCsv = () => {
        const url = reportsExport.url({
            query: {
                period,
                start_date:
                    period === 'custom' ? filters.start_date : undefined,
                end_date: period === 'custom' ? filters.end_date : undefined,
            },
        });
        window.location.href = url;
    };

    return (
        <>
            <Head title="Reports & Business Analytics" />

            <div className="space-y-4 p-3 sm:space-y-6 sm:p-6 lg:p-8">
                {/* Header Section */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div>
                        <div className="flex items-center gap-2 sm:gap-2.5">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-[#01B5E5] sm:size-8 sm:rounded-xl">
                                <BarChart3 className="size-4 sm:size-4.5" />
                            </span>
                            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                                Business Reports & Analytics
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                            Real-time financial performance, volume throughput,
                            machine utilization, and retail sales.
                        </p>
                    </div>

                    {/* Toolbar Actions */}
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-2.5">
                        {/* Period Selector Tabs */}
                        <div className="inline-flex w-full scrollbar-none justify-between overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs sm:w-auto sm:justify-start sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900">
                            {(
                                [
                                    { key: 'today', label: 'Today' },
                                    { key: '7d', label: '7 Days' },
                                    { key: '30d', label: '30 Days' },
                                    { key: 'month', label: 'This Month' },
                                    { key: 'custom', label: 'Custom' },
                                ] as const
                            ).map((tab) => {
                                const isActive = period === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() =>
                                            handlePeriodChange(tab.key)
                                        }
                                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs ${
                                            isActive
                                                ? 'bg-[#01B5E5] text-white shadow-xs'
                                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* CSV Export Button */}
                        <Button
                            variant="outline"
                            onClick={handleExportCsv}
                            className="inline-flex h-8.5 w-full cursor-pointer items-center justify-center rounded-xl border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 shadow-xs hover:border-[#01B5E5] hover:bg-sky-50/50 hover:text-[#01B5E5] sm:h-9 sm:w-auto sm:rounded-2xl sm:px-3.5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                            <Download className="mr-1.5 size-3.5 text-[#01B5E5]" />
                            Export CSV
                        </Button>
                    </div>
                </div>

                {/* Period Active Range Info Banner */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-[11px] text-slate-600 sm:rounded-2xl sm:px-4 sm:py-2 sm:text-xs dark:border-slate-800/80 dark:bg-slate-900/50 dark:text-slate-400">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <Calendar className="size-3.5 shrink-0 text-[#01B5E5]" />
                        <span className="font-semibold">Active Period:</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                            {filters.start_formatted} – {filters.end_formatted}
                        </span>
                        <span className="rounded-md bg-slate-200/60 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 sm:text-[11px] dark:bg-slate-800 dark:text-slate-400">
                            {filters.comparison_label}
                        </span>
                    </div>
                    {period === 'custom' && (
                        <button
                            type="button"
                            onClick={() => setIsCustomDateOpen(true)}
                            className="cursor-pointer text-[11px] font-bold text-[#01B5E5] hover:underline sm:text-xs"
                        >
                            Adjust Date Range
                        </button>
                    )}
                </div>

                {/* Primary KPI Cards */}
                <ReportsKpiCards
                    financial={financial}
                    operational={operational}
                    growth={growth}
                />

                {/* Interactive Timeline Bar Chart */}
                <ReportsTimelineChart timeline={timeline} />

                {/* Service Breakdown & Payment Methods */}
                <ReportsServiceMix
                    service_modes={service_modes}
                    service_tiers={service_tiers}
                    payment_methods={financial.payment_methods}
                />

                {/* Operations Bento Grid */}
                <ReportsOperationsBento
                    hourly_peak={hourly_peak}
                    machine_utilization={machine_utilization}
                    staff_performance={staff_performance}
                    top_supplies={top_supplies}
                />
            </div>

            {/* Custom Date Range Modal */}
            <CustomDateModal
                open={isCustomDateOpen}
                onOpenChange={setIsCustomDateOpen}
                startDate={filters.start_date}
                endDate={filters.end_date}
                onApply={handleApplyCustomDate}
            />
        </>
    );
}
