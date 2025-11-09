import { useState } from 'react';

export default function RegisterPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleRegister = (e) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        // Handle registration logic here
        console.log('Register attempt:', { name, email, password });
    };

    const handleSSORegister = () => {
        console.log('University SSO signup');
    };

    const handleGitHubRegister = () => {
        console.log('GitHub signup');
    };

    return (
        <div
            className="relative flex h-auto min-h-screen w-full flex-col bg-(--color-bg) group/design-root overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="layout-container flex h-full grow flex-col">
                <div className="px-40 flex flex-1 justify-center py-5">
                    <div className="layout-content-container flex flex-col w-lg max-w-lg py-5 flex-1">
                        <h2 className="text-(--color-text) tracking-light text-[28px] font-bold leading-tight px-4 text-center pb-3 pt-5">
                            Create your account
                        </h2>
                        <form onSubmit={handleRegister} className="flex flex-col">
                            <div className="flex flex-wrap items-end gap-4 px-4 py-3">
                                <label className="flex flex-col min-w-40 flex-1">
                                    <p className="text-(--color-text) text-base font-medium leading-normal pb-2">
                                        Full Name
                                    </p>
                                    <input
                                        type="text"
                                        placeholder="John Doe"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-(--color-text) focus:outline-0 focus:ring-0 border border-(--color-border) bg-(--color-bg) focus:border-(--color-border) h-14 placeholder:text-(--color-text-muted) p-[15px] text-base font-normal leading-normal"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </label>
                            </div>
                            <div className="flex flex-wrap items-end gap-4 px-4 py-3">
                                <label className="flex flex-col min-w-40 flex-1">
                                    <p className="text-(--color-text) text-base font-medium leading-normal pb-2">
                                        Email
                                    </p>
                                    <input
                                        type="email"
                                        placeholder="your.email@university.edu"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-(--color-text) focus:outline-0 focus:ring-0 border border-(--color-border) bg-(--color-bg) focus:border-(--color-border) h-14 placeholder:text-(--color-text-muted) p-[15px] text-base font-normal leading-normal"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </label>
                            </div>
                            <div className="flex flex-wrap items-end gap-4 px-4 py-3">
                                <label className="flex flex-col min-w-40 flex-1">
                                    <p className="text-(--color-text) text-base font-medium leading-normal pb-2">
                                        Password
                                    </p>
                                    <input
                                        type="password"
                                        placeholder="Enter a secure password"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-(--color-text) focus:outline-0 focus:ring-0 border border-(--color-border) bg-(--color-bg) focus:border-(--color-border) h-14 placeholder:text-(--color-text-muted) p-[15px] text-base font-normal leading-normal"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </label>
                            </div>
                            <div className="flex flex-wrap items-end gap-4 px-4 py-3">
                                <label className="flex flex-col min-w-40 flex-1">
                                    <p className="text-(--color-text) text-base font-medium leading-normal pb-2">
                                        Confirm Password
                                    </p>
                                    <input
                                        type="password"
                                        placeholder="Re-enter your password"
                                        className="form-input flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-(--color-text) focus:outline-0 focus:ring-0 border border-(--color-border) bg-(--color-bg) focus:border-(--color-border) h-14 placeholder:text-(--color-text-muted) p-[15px] text-base font-normal leading-normal"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </label>
                            </div>
                            <div className="flex px-4 py-3">
                                <button
                                    type="submit"
                                    className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 flex-1 bg-(--color-bg-button-primary) text-(--color-text-on-primary) text-sm font-bold leading-normal tracking-[0.015em]"
                                >
                                    <span className="truncate">Sign Up</span>
                                </button>
                            </div>
                        </form>

                        <p className="text-(--color-text-muted) text-sm font-normal leading-normal pb-3 pt-1 px-4 text-center">
                            Or sign up with
                        </p>
                        <div className="flex justify-center">
                            <div className="flex flex-1 gap-3 flex-wrap px-4 py-3 max-w-[480px] justify-center">
                                <button
                                    onClick={handleSSORegister}
                                    className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-bold leading-normal tracking-[0.015em] grow"
                                >
                                    <span className="truncate">University SSO</span>
                                </button>
                                <button
                                    onClick={handleGitHubRegister}
                                    className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-(--color-bg-button) text-(--color-text) text-sm font-bold leading-normal tracking-[0.015em] grow"
                                >
                                    <span className="truncate">GitHub</span>
                                </button>
                            </div>
                        </div>

                        <p className="text-(--color-text-muted) text-sm font-normal leading-normal pb-3 pt-1 px-4 text-center underline cursor-pointer">
                            Already have an account? Log in
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
