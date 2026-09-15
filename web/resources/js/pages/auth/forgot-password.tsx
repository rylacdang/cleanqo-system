import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <div className="w-full">
            <Head title="Reset Password" />

            {/* Minimalist Heading matching sogon.png */}
            <div className="mb-6 text-center">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Reset Password
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                    Enter your email to receive a password reset link
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-center text-xs font-medium text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <Form {...email.form()} className="flex flex-col gap-3.5">
                {({ processing, errors }) => (
                    <>
                        <div className="space-y-3">
                            <div>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="Email address"
                                    className="h-11 rounded-xl border-slate-200 bg-slate-50/50 px-3.5 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.email}
                                    className="mt-1"
                                />
                            </div>

                            <Button
                                className="h-11 w-full rounded-xl bg-[#01B5E5] text-sm font-bold text-white shadow-md shadow-[#01B5E5]/20 transition-all hover:bg-[#0284C7] active:scale-[0.98]"
                                disabled={processing}
                                data-test="email-password-reset-link-button"
                            >
                                {processing && <Spinner className="mr-2" />}
                                Email Reset Link
                            </Button>
                        </div>

                        <div className="pt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                            Remember your password?{' '}
                            <TextLink
                                href={login()}
                                className="font-semibold text-[#01B5E5] hover:underline"
                            >
                                Return to log in
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </div>
    );
}
