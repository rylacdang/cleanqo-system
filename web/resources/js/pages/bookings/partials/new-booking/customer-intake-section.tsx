import { Phone, User } from 'lucide-react';
import InputError from '@/components/input-error';
import { Combobox } from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface CustomerOptionItem {
    value: string;
    label: string;
    description: string;
}

interface CustomerIntakeSectionProps {
    customerMode: 'guest' | 'registered';
    onCustomerModeChange: (mode: 'guest' | 'registered') => void;
    customerId: string | number;
    customerName: string;
    customerPhone: string;
    onCustomerSelect: (customerIdStr: string) => void;
    onCustomerNameChange: (name: string) => void;
    onCustomerPhoneChange: (phone: string) => void;
    customerOptions: CustomerOptionItem[];
    errors: {
        customer_id?: string;
        customer_name?: string;
        customer_phone?: string;
    };
}

export default function CustomerIntakeSection({
    customerMode,
    onCustomerModeChange,
    customerId,
    customerName,
    customerPhone,
    onCustomerSelect,
    onCustomerNameChange,
    onCustomerPhoneChange,
    customerOptions,
    errors,
}: CustomerIntakeSectionProps) {
    return (
        <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 sm:rounded-2xl sm:p-3 dark:border-slate-800 dark:bg-slate-800/30">
            <div className="flex items-center justify-between pb-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Customer Details <span className="text-rose-500">*</span>
                </span>
                <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-[10px] font-bold sm:text-[11px] dark:border-slate-700 dark:bg-slate-900">
                    <button
                        type="button"
                        onClick={() => onCustomerModeChange('guest')}
                        className={`rounded-lg px-2 py-0.5 transition-all sm:px-2.5 ${
                            customerMode === 'guest'
                                ? 'bg-[#01B5E5] text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                        }`}
                    >
                        Walk-in Guest
                    </button>
                    <button
                        type="button"
                        onClick={() => onCustomerModeChange('registered')}
                        className={`rounded-lg px-2 py-0.5 transition-all sm:px-2.5 ${
                            customerMode === 'registered'
                                ? 'bg-[#01B5E5] text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                        }`}
                    >
                        Registered
                    </button>
                </div>
            </div>

            {customerMode === 'registered' ? (
                <div className="space-y-1">
                    <Label
                        htmlFor="registered_cust"
                        className="text-xs font-bold text-slate-700 dark:text-slate-300"
                    >
                        Select Customer Account{' '}
                        <span className="text-rose-500">*</span>
                    </Label>
                    <Combobox
                        id="registered_cust"
                        options={customerOptions}
                        value={customerId ? String(customerId) : ''}
                        onValueChange={onCustomerSelect}
                        placeholder="Choose registered customer..."
                        searchPlaceholder="Search customer name or email..."
                        emptyText="No registered customer found."
                        icon={User}
                    />
                    <InputError
                        message={errors.customer_id || errors.customer_name}
                    />
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                        <Label
                            htmlFor="guest_name"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Customer Name{' '}
                            <span className="text-rose-500">*</span>
                        </Label>
                        <div className="relative">
                            <User className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                id="guest_name"
                                type="text"
                                value={customerName}
                                onChange={(e) =>
                                    onCustomerNameChange(e.target.value)
                                }
                                placeholder="e.g. Juan Dela Cruz"
                                className="h-9 rounded-xl border-slate-200 bg-white pl-10 text-xs focus-visible:ring-[#01B5E5] sm:h-9.5 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900"
                                required
                            />
                        </div>
                        <InputError message={errors.customer_name} />
                    </div>

                    <div className="space-y-1">
                        <Label
                            htmlFor="guest_phone"
                            className="text-xs font-bold text-slate-700 dark:text-slate-300"
                        >
                            Phone Number
                        </Label>
                        <div className="relative">
                            <Phone className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                                id="guest_phone"
                                type="tel"
                                inputMode="numeric"
                                maxLength={11}
                                pattern="09[0-9]{9}"
                                title="11 digits starting with 09, without spaces or hyphens"
                                value={customerPhone}
                                onChange={(e) =>
                                    onCustomerPhoneChange(
                                        e.target.value
                                            .replace(/[^0-9]/g, '')
                                            .slice(0, 11),
                                    )
                                }
                                placeholder="09XXXXXXXXX (11 digits)"
                                className="h-9 rounded-xl border-slate-200 bg-white pl-10 text-xs focus-visible:ring-[#01B5E5] sm:h-9.5 sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900"
                            />
                        </div>
                        <InputError message={errors.customer_phone} />
                    </div>
                </div>
            )}
        </div>
    );
}
