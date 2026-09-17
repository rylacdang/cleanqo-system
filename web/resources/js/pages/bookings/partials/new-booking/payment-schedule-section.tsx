import { FileText } from 'lucide-react';
import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface PaymentScheduleSectionProps {
    paymentStatus: 'unpaid' | 'paid';
    paymentMethod: 'cash' | 'gcash';
    onPaymentStatusChange: (status: 'unpaid' | 'paid') => void;
    onPaymentMethodChange: (method: 'cash' | 'gcash') => void;
    specialNotes: string;
    onSpecialNotesChange: (notes: string) => void;
}

export default function PaymentScheduleSection({
    paymentStatus,
    paymentMethod,
    onPaymentStatusChange,
    onPaymentMethodChange,
    specialNotes,
    onSpecialNotesChange,
}: PaymentScheduleSectionProps) {
    const [isNotesExpanded, setIsNotesExpanded] = useState(false);

    return (
        <div className="space-y-3">
            {/* Payment Settlement */}
            <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-2.5 sm:rounded-2xl sm:p-3 dark:border-slate-800 dark:bg-slate-800/30">
                <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                    <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Payment Settlement
                    </Label>
                    <span className="text-[10px] font-semibold text-slate-500 sm:text-[11px] dark:text-slate-400">
                        {paymentStatus === 'paid'
                            ? `Settling now via ${paymentMethod.toUpperCase()}`
                            : 'Collect payment upon laundry pickup'}
                    </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => onPaymentStatusChange('unpaid')}
                        className={`flex h-8 items-center justify-center rounded-xl border text-[11px] font-black transition-all sm:h-8.5 sm:text-xs ${
                            paymentStatus === 'unpaid'
                                ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                        }`}
                    >
                        Pay on Pickup (Unpaid)
                    </button>
                    <button
                        type="button"
                        onClick={() => onPaymentStatusChange('paid')}
                        className={`flex h-8 items-center justify-center rounded-xl border text-[11px] font-black transition-all sm:h-8.5 sm:text-xs ${
                            paymentStatus === 'paid'
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                        }`}
                    >
                        Paid Now
                    </button>
                </div>

                {paymentStatus === 'paid' && (
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                            type="button"
                            onClick={() => onPaymentMethodChange('cash')}
                            className={`flex h-7.5 items-center justify-center rounded-xl border text-[11px] font-black transition-all sm:h-8 sm:text-xs ${
                                paymentMethod === 'cash'
                                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                            }`}
                        >
                            Cash
                        </button>
                        <button
                            type="button"
                            onClick={() => onPaymentMethodChange('gcash')}
                            className={`flex h-7.5 items-center justify-center rounded-xl border text-[11px] font-black transition-all sm:h-8 sm:text-xs ${
                                paymentMethod === 'gcash'
                                    ? 'border-[#01B5E5] bg-[#01B5E5] text-white shadow-xs'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                            }`}
                        >
                            GCash
                        </button>
                    </div>
                )}
            </div>

            {/* Special Instructions (Collapsible Link) */}
            <div className="pt-0.5">
                {!isNotesExpanded && !specialNotes ? (
                    <button
                        type="button"
                        onClick={() => setIsNotesExpanded(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#01B5E5] dark:text-slate-400"
                    >
                        <FileText className="size-3.5" />
                        <span>+ Add Special Laundry Notes (Optional)</span>
                    </button>
                ) : (
                    <div className="space-y-1">
                        <div className="flex items-center justify-between">
                            <Label
                                htmlFor="special_notes"
                                className="text-xs font-bold text-slate-700 dark:text-slate-300"
                            >
                                Special Laundry Notes (Optional)
                            </Label>
                            <button
                                type="button"
                                onClick={() => {
                                    onSpecialNotesChange('');
                                    setIsNotesExpanded(false);
                                }}
                                className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                            >
                                Clear & Close
                            </button>
                        </div>
                        <Textarea
                            id="special_notes"
                            rows={2}
                            value={specialNotes}
                            onChange={(e) =>
                                onSpecialNotesChange(e.target.value)
                            }
                            placeholder="e.g. Separate whites from colored, extra fabric conditioner..."
                            className="min-h-14 resize-none rounded-2xl border-slate-200 bg-white p-2.5 text-xs focus-visible:ring-[#01B5E5] dark:border-slate-700 dark:bg-slate-900"
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
