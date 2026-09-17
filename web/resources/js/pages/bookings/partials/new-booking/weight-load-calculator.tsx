import { Scale } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface WeightLoadCalculatorProps {
    weightKg: string;
    onWeightChange: (val: string) => void;
    computedLoads: number;
    pricePerLoad: number;
}

export default function WeightLoadCalculator({
    weightKg,
    onWeightChange,
    computedLoads,
    pricePerLoad,
}: WeightLoadCalculatorProps) {
    return (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
                <Label
                    htmlFor="weight_kg"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                    Weight (kg) <span className="text-rose-500">*</span>
                </Label>
                <div className="relative">
                    <Scale className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                        id="weight_kg"
                        type="number"
                        step="0.1"
                        min="0.5"
                        max="8"
                        value={weightKg}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val > 8) {
                                onWeightChange('8.00');
                            } else {
                                onWeightChange(e.target.value);
                            }
                        }}
                        className="h-9 rounded-xl border-slate-200 bg-slate-50/50 pl-10 text-xs font-bold focus-visible:ring-[#01B5E5] sm:h-9.5 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-800/60"
                        required
                    />
                </div>
            </div>

            <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Calculated Loads & Rate
                </Label>
                <div className="flex h-9 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs sm:h-9.5 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-800">
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">
                        {computedLoads} Load
                        {computedLoads > 1 ? 's' : ''} (8kg max)
                    </span>
                    <span className="font-bold text-slate-500 dark:text-slate-400">
                        ₱{pricePerLoad.toFixed(0)}/load
                    </span>
                </div>
            </div>
        </div>
    );
}
