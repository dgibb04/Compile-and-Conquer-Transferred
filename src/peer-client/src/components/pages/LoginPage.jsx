import { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { navigateTo } = useNavigation();

    const handleLogin = (e) => {
        e.preventDefault();
        console.log('Login attempt:', { email, password });
    };

    const handleSSOLogin = () => console.log('University SSO login');
    const handleGitHubLogin = () => console.log('GitHub login');

    return (
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="flex flex-col items-center justify-start flex-1 px-4 sm:px-10 md:px-20 lg:px-40 py-6 md:py-10">
                <div className="w-full max-w-md bg-transparent flex flex-col py-5">
                    <h2 className="text-(--color-text) text-2xl sm:text-[28px] font-bold leading-tight text-center pb-3 pt-2">
                        Welcome back!
                    </h2>

                    <form onSubmit={handleLogin} className="flex flex-col w-full">
                        <div className="flex flex-col gap-2 px-2 sm:px-4 py-3">
                            <label className="flex flex-col w-full">
                                <p className="text-(--color-text) text-base font-medium pb-2">
                                    Email or username
                                </p>
                                <input
                                    type="text"
                                    placeholder="your.email@university.edu"
                                    className="form-input w-full rounded-lg border border-(--color-border) bg-(--color-bg)
                             text-(--color-text) placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border) h-12 sm:h-14 p-3 text-base"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </label>
                        </div>

                        <div className="flex flex-col gap-2 px-2 sm:px-4 py-3">
                            <label className="flex flex-col w-full">
                                <p className="text-(--color-text) text-base font-medium pb-2">
                                    Password
                                </p>
                                <input
                                    type="password"
                                    placeholder="Enter your password"
                                    className="form-input w-full rounded-lg border border-(--color-border) bg-(--color-bg)
                             text-(--color-text) placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border) h-12 sm:h-14 p-3 text-base"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </label>
                        </div>

                        <p className="text-(--color-text-muted) text-sm text-right pr-4 underline cursor-pointer">
                            Forgot password?
                        </p>

                        <div className="flex px-2 sm:px-4 py-4">
                            <button
                                type="submit"
                                className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                           bg-(--color-bg-button-primary) text-(--color-text-on-primary)
                           text-sm font-bold tracking-wide hover:opacity-90 transition"
                            >
                                Log In
                            </button>
                        </div>
                    </form>

                    <p className="text-(--color-text-muted) text-sm text-center pb-2 pt-1">
                        Or continue with
                    </p>

                    <div className="flex flex-wrap justify-center gap-3 px-4 py-3">
                        <button
                            onClick={handleSSOLogin}
                            className="flex-1 min-w-[140px] sm:min-w-40 rounded-lg h-12 sm:h-14
                         bg-(--color-bg-button) text-(--color-text)
                         text-sm font-bold tracking-wide hover:opacity-90 transition"
                        >
                            University SSO
                        </button>
                        <button
                            onClick={handleGitHubLogin}
                            className="flex-1 min-w-[140px] sm:min-w-40 rounded-lg h-12 sm:h-14
                         bg-(--color-bg-button) text-(--color-text)
                         text-sm font-bold tracking-wide hover:opacity-90 transition"
                        >
                            GitHub
                        </button>
                    </div>

                    <button
                        onClick={() => navigateTo('register')}
                        className="text-(--color-text-muted) text-sm text-center underline pt-4 cursor-pointer"
                    >
                        Don’t have an account? Sign up
                    </button>
                </div>
            </div>
        </div>
    );
}