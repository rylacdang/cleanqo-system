import { Form } from '@inertiajs/react';
import { pickupReview } from '@/routes/operation';
import { useOperation } from '@/hooks/use-operation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import InputError from '@/components/input-error';
import type { BookingItem } from '@/types/booking';

export default function PickupReview({ booking }: { booking: BookingItem }) {
    const operation = useOperation();
    if (
        !booking.pickup_delayed ||
        ['completed', 'cancelled'].includes(booking.status)
    )
        return null;
    return (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
            <p className="font-semibold">Pickup may be delayed</p>
            <p className="text-sm">
                Review the pickup estimate after reopening. Leave the revised
                time blank to confirm the current estimate.
            </p>
            <Form
                action={pickupReview(booking.id)}
                options={{ preserveScroll: true }}
            >
                {({ processing, errors }) => (
                    <div className="space-y-2">
                        <label
                            htmlFor={`pickup-${booking.id}`}
                            className="text-sm"
                        >
                            Revised pickup date and time
                        </label>
                        <Input
                            id={`pickup-${booking.id}`}
                            type="datetime-local"
                            name="estimated_pickup_at"
                            disabled={
                                !operation?.is_open ||
                                processing ||
                                booking.intake_status !== 'confirmed'
                            }
                        />
                        <InputError
                            message={
                                errors.estimated_pickup_at || errors.operation
                            }
                        />
                        <Button
                            type="submit"
                            disabled={
                                !operation?.is_open ||
                                processing ||
                                booking.intake_status !== 'confirmed'
                            }
                        >
                            Confirm pickup estimate
                        </Button>
                    </div>
                )}
            </Form>
        </div>
    );
}
