import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
// import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
// import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    return (
        <div className="mx-auto w-full max-w-md">
            <Head title="Log in" />

            {/* Roomy Minimalist Heading */}
            <div className="mb-6 text-center sm:mb-8">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl dark:text-white">
                    Welcome back
                </h1>
                <p className="mt-1.5 text-xs text-slate-500 sm:text-sm md:text-base dark:text-slate-400">
                    We're so excited to see you again!
                </p>
            </div>

            {/* Status Notice */}
            {status && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-center text-xs font-medium text-emerald-700 sm:mb-5 sm:p-3 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-3.5 sm:gap-4"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="space-y-3.5 sm:space-y-4">
                            {/* Email Input */}
                            <div>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="Email"
                                    className="h-11 rounded-xl border-slate-200 bg-slate-50/50 px-3.5 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 sm:h-12 sm:px-4 sm:text-base dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.email}
                                    className="mt-1 text-xs sm:text-sm"
                                />
                            </div>

                            {/* Password Input */}
                            <div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Password"
                                    className="h-11 rounded-xl border-slate-200 bg-slate-50/50 px-3.5 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 sm:h-12 sm:px-4 sm:text-base dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.password}
                                    className="mt-1 text-xs sm:text-sm"
                                />
                            </div>

                            {/* Row directly under password: Remember me on left, Forgot password on right */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="remember"
                                        name="remember"
                                        tabIndex={3}
                                        className="size-4 rounded data-[state=checked]:border-[#01B5E5] data-[state=checked]:bg-[#01B5E5]"
                                    />
                                    <Label
                                        htmlFor="remember"
                                        className="cursor-pointer text-xs font-medium text-slate-600 select-none dark:text-slate-400"
                                    >
                                        Remember me
                                    </Label>
                                </div>

                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="text-xs font-semibold text-[#01B5E5] hover:text-[#0284C7] hover:underline"
                                        tabIndex={4}
                                    >
                                        Forgot your password?
                                    </TextLink>
                                )}
                            </div>

                            {/* Primary Log in Button */}
                            <Button
                                type="submit"
                                className="mt-1 h-11 w-full rounded-xl bg-[#01B5E5] text-sm font-bold text-white shadow-md shadow-[#01B5E5]/20 transition-all hover:bg-[#0284C7] active:scale-[0.98] disabled:opacity-50 sm:mt-2 sm:h-12 sm:text-base"
                                tabIndex={5}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner className="mr-2" />}
                                Log in
                            </Button>
                        </div>

                        {/* Passkey Integration (commented out for now as requested) */}
                        {/* <div className="pt-1">
                            <PasskeyVerify separator="or" />
                        </div> */}

                        {/* Registration is unavailable on the admin website.
                        <div className="pt-3 text-center text-xs text-slate-500 sm:pt-4 sm:text-sm dark:text-slate-400">
                            Don't have an account?{' '}
                            <TextLink
                                href={register()}
                                tabIndex={6}
                                className="font-semibold text-[#01B5E5] hover:underline"
                            >
                                Sign Up
                            </TextLink>
                        </div>
                        */}
                    </>
                )}
            </Form>
        </div>
    );
}
