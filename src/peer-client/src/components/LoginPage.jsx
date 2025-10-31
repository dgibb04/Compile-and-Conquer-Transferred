import { useState } from 'react';
import Header from './Header';

export default function LoginPage({ onNavClick, currentPage, isLoggedIn }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        // Handle login logic here
        console.log('Login attempt:', { email, password });
    };

    const handleSSOLogin = () => {
        // Handle University SSO login
        console.log('University SSO login');
    };

    const handleGitHubLogin = () => {
        // Handle GitHub login
        console.log('GitHub login');
    };

    return (
        <div
            className="relative flex h-auto min-h-screen w-full flex-col bg-[var(--color-bg)] group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                <Header onNavClick={onNavClick} currentPage={currentPage} isLoggedIn={isLoggedIn} />
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col w-[512px] max-w-[512px] py-5 flex-1">
                        <h2 className="text-[var(--color-text)] tracking-light text-[28px] font-bold leading-tight px-4 text-center pb-3 pt-5">
                            Welcome back
                        </h2>
                        <form onSubmit={handleLogin} className="flex flex-col">
                            <div className="flex max-w-[480px] flex-wrap items-end gap-4 px-4 py-3">
                                <label className="flex flex-col min-w-40 flex-1">
                                    <p className="text-[var(--color-text)] text-base font-medium leading-normal pb-2">
                                        Email or username
                                    </p>
                                    <input
                                        type="text"
                                        placeholder="your.email@university.edu"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[var(--color-text)] focus:outline-0 focus:ring-0 border border-[var(--color-border)] bg-[var(--color-bg)] focus:border-[var(--color-border)] h-14 placeholder:text-[var(--color-text-muted)] p-[15px] text-base font-normal leading-normal"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </label>
                            </div>
                            <div className="flex max-w-[480px] flex-wrap items-end gap-4 px-4 py-3">
                                <label className="flex flex-col min-w-40 flex-1">
                                    <p className="text-[var(--color-text)] text-base font-medium leading-normal pb-2">
                                        Password
                                    </p>
                                    <input
                                        type="password"
                                        placeholder="Enter your password"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-[var(--color-text)] focus:outline-0 focus:ring-0 border border-[var(--color-border)] bg-[var(--color-bg)] focus:border-[var(--color-border)] h-14 placeholder:text-[var(--color-text-muted)] p-[15px] text-base font-normal leading-normal"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </label>
                            </div>
                            <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal pb-3 pt-1 px-4 underline cursor-pointer">
                                Forgot password?
                            </p>
                            <div className="flex px-4 py-3">
                                <button
                                    type="submit"
                                    className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 flex-1 bg-[var(--color-bg-button-primary)] text-[var(--color-text-on-primary)] text-sm font-bold leading-normal tracking-[0.015em]"
                                >
                                    <span className="truncate">Log In</span>
                                </button>
                            </div>
                        </form>
                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal pb-3 pt-1 px-4 text-center">
                            Or continue with
                        </p>
                        <div className="flex justify-center">
                            <div className="flex flex-1 gap-3 flex-wrap px-4 py-3 max-w-[480px] justify-center">
                                <button
                                    onClick={handleSSOLogin}
                                    className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-[var(--color-bg-button)] text-[var(--color-text)] text-sm font-bold leading-normal tracking-[0.015em] grow"
                                >
                                    <span className="truncate">University SSO</span>
                                </button>
                                <button
                                    onClick={handleGitHubLogin}
                                    className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-[var(--color-bg-button)] text-[var(--color-text)] text-sm font-bold leading-normal tracking-[0.015em] grow"
                                >
                                    <span className="truncate">GitHub</span>
                                </button>
                            </div>
                        </div>
                        <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal pb-3 pt-1 px-4 text-center underline cursor-pointer">
                            Don't have an account? Sign up
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

