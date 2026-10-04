import { Form, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { close, reopen } from '@/routes/operation';
import { useOperation } from '@/hooks/use-operation';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from '@/components/ui/dialog';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import type { Auth } from '@/types';

export default function OperationControl() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const operation = useOperation();
    const [open, setOpen] = useState(false);
    const [action, setAction] = useState<'close' | 'reopen'>('close');
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    if (!['staff', 'admin'].includes(String(auth.user.role))) return null;
    const reopening = action === 'reopen';
    const label =
        operation?.is_open === false
            ? 'Reopen operation'
            : 'Temporarily close operation';
    const dialogLabel = reopening
        ? 'Reopen operation'
        : 'Temporarily close operation';
    return (
        <div className="space-y-4">
            <Heading
                variant="small"
                title="Operation availability"
                description="Pause bookings during water, electricity, or other interruptions."
            />
            {operation?.closed_at && (
                <p className="text-muted-foreground text-sm">
                    Closed since{' '}
                    {new Date(operation.closed_at).toLocaleString()}
                </p>
            )}
            {message && (
                <p role="status" className="text-sm text-emerald-700">
                    {message}
                </p>
            )}
            <Dialog
                open={open}
                onOpenChange={(next) => {
                    if (!submitting) {
                        if (next)
                            setAction(
                                operation?.is_open === false
                                    ? 'reopen'
                                    : 'close',
                            );
                        setOpen(next);
                    }
                }}
            >
                <DialogTrigger asChild>
                    <Button
                        variant={
                            operation?.is_open === false
                                ? 'default'
                                : 'destructive'
                        }
                        disabled={!operation || submitting}
                    >
                        {label}
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogTitle>{dialogLabel}</DialogTitle>
                    <DialogDescription>
                        {reopening
                            ? 'Resume booking actions and saved machine countdowns? Staff must restart the physical appliances separately.'
                            : 'Pause all booking actions and machine countdowns? Staff must stop the physical appliances separately.'}
                    </DialogDescription>
                    <Form
                        action={reopening ? reopen() : close()}
                        options={{ preserveScroll: true }}
                        onStart={() => {
                            setSubmitting(true);
                            setMessage(null);
                        }}
                        onFinish={() => setSubmitting(false)}
                        onSuccess={() => {
                            setOpen(false);
                            setMessage(
                                reopening
                                    ? 'Operation reopened.'
                                    : 'Operation temporarily closed.',
                            );
                        }}
                    >
                        {({ processing, errors }) => (
                            <div className="space-y-4">
                                <InputError message={errors.operation} />
                                <div className="flex justify-end gap-2">
                                    <DialogClose asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={processing}
                                        >
                                            Cancel
                                        </Button>
                                    </DialogClose>
                                    <Button type="submit" disabled={processing}>
                                        {processing ? 'Saving…' : dialogLabel}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
