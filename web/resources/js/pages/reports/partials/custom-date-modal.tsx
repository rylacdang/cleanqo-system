import { Calendar } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import BaseModal from '@/components/base-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface CustomDateModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    startDate: string;
    endDate: string;
    onApply: (startDate: string, endDate: string) => void;
}

export default function CustomDateModal({
    open,
    onOpenChange,
    startDate,
    endDate,
    onApply,
}: CustomDateModalProps) {
    const [customStart, setCustomStart] = useState(startDate);
    const [customEnd, setCustomEnd] = useState(endDate);
    const [dateError, setDateError] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            setCustomStart(startDate);
            setCustomEnd(endDate);
            setDateError(null);
        }
    }, [open, startDate, endDate]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setDateError(null);

        if (!customStart || !customEnd) {
            setDateError('Please specify both start and end dates.');
            return;
        }

        if (customStart > customEnd) {
            setDateError('Start date must be before or equal to end date.');
            return;
        }

        onApply(customStart, customEnd);
        onOpenChange(false);
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            title="Select Custom Date Window"
            description="Choose the start and end dates to compute real-time metrics and reports."
            icon={Calendar}
            iconClassName="text-[#01B5E5] bg-sky-50 dark:bg-sky-950/40"
            maxWidth="sm"
        >
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                {dateError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                        {dateError}
                    </div>
                )}

                <div className="space-y-1.5">
                    <Label
                        htmlFor="start_date"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Start Date
                    </Label>
                    <Input
                        id="start_date"
                        type="date"
                        value={customStart}
                        onChange={(e) => setCustomStart(e.target.value)}
                        required
                        className="h-10 rounded-xl"
                    />
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="end_date"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        End Date
                    </Label>
                    <Input
                        id="end_date"
                        type="date"
                        value={customEnd}
                        onChange={(e) => setCustomEnd(e.target.value)}
                        required
                        className="h-10 rounded-xl"
                    />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        className="cursor-pointer rounded-xl text-xs font-bold"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        className="cursor-pointer rounded-xl bg-[#01B5E5] text-xs font-bold text-white hover:bg-[#01B5E5]/90"
                    >
                        Apply Filter
                    </Button>
                </div>
            </form>
        </BaseModal>
    );
}
