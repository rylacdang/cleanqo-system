import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    return (
        <div className="mx-auto w-full max-w-md">
            <Head title="Sign Up" />

            {/* Roomy Minimalist Heading */}
            <div className="mb-8 text-center">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                    Create account
                </h1>
                <p className="mt-2 text-sm text-slate-500 sm:text-base dark:text-slate-400">
                    Enter your details below to get started
                </p>
            </div>

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-3.5"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="space-y-3.5">
                            <div>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    placeholder="Full name"
                                    className="h-12 rounded-xl border-slate-200 bg-slate-50/50 px-4 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 sm:text-base dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.name}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    placeholder="Email address"
                                    className="h-12 rounded-xl border-slate-200 bg-slate-50/50 px-4 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 sm:text-base dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.email}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <PasswordInput
                                    id="password"
                                    required
                                    tabIndex={3}
                                    autoComplete="new-password"
                                    name="password"
                                    placeholder="Password"
                                    passwordrules={passwordRules}
                                    className="h-12 rounded-xl border-slate-200 bg-slate-50/50 px-4 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 sm:text-base dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.password}
                                    className="mt-1"
                                />
                            </div>

                            <div>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    tabIndex={4}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    placeholder="Confirm password"
                                    passwordrules={passwordRules}
                                    className="h-12 rounded-xl border-slate-200 bg-slate-50/50 px-4 text-sm placeholder:text-slate-400 focus:border-[#01B5E5] focus:bg-white focus:ring-[#01B5E5]/20 sm:text-base dark:border-slate-800 dark:bg-slate-950/50 dark:focus:bg-slate-950"
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                    className="mt-1"
                                />
                            </div>

                            <Button
                                type="submit"
                                className="mt-2 h-12 w-full rounded-xl bg-[#01B5E5] text-base font-bold text-white shadow-md shadow-[#01B5E5]/20 transition-all hover:bg-[#0284C7] active:scale-[0.98] disabled:opacity-50"
                                tabIndex={5}
                                disabled={processing}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner className="mr-2" />}
                                Sign Up
                            </Button>
                        </div>

                        <div className="pt-3 text-center text-sm text-slate-500 dark:text-slate-400">
                            Already have an account?{' '}
                            <TextLink
                                href={login()}
                                tabIndex={6}
                                className="font-semibold text-[#01B5E5] hover:underline"
                            >
                                Log in
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </div>
    );
}
