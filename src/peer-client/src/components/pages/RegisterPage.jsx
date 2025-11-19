import { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { api } from "../../api/client";
import { API_BASE_URL } from "../../api/config";
export default function RegisterPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState(null);

    const { navigateTo } = useNavigation();

   

const handleRegister = async (e) => {
  e.preventDefault();
  setError(null);

  if (password !== confirmPassword) {
    setError("Passwords don't match");
    return;
  }

  try {
    await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });

    navigateTo("login");  // Move to login page
  } catch (err) {
    setError(err.message);
  }
};


    const handleSSORegister = () => console.log('University SSO signup');
    const handleGitHubRegister = () => console.log('GitHub signup');

    return (
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="flex flex-col items-center justify-start md:justify-center flex-1 px-4 sm:px-10 md:px-20 lg:px-40 pt-8 md:pt-16 pb-10">
                <div className="w-full max-w-md bg-transparent flex flex-col py-4 sm:py-6">
                    <h2 className="text-(--color-text) text-2xl sm:text-[28px] font-bold leading-tight text-center pb-3">
                        Create your account
                    </h2>

                    <form onSubmit={handleRegister} className="flex flex-col">
                        {/* Name */}
                        <div className="flex flex-col gap-2 px-2 sm:px-4 py-2">
                            <label className="flex flex-col w-full">
                                <p className="text-(--color-text) text-base font-medium pb-2">
                                    Full Name
                                </p>
                                <input
                                    type="text"
                                    placeholder="John Doe"
                                    className="form-input w-full rounded-lg border border-(--color-border)
                             bg-(--color-bg) text-(--color-text)
                             placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border)
                             h-12 sm:h-14 p-3 text-base"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </label>
                        </div>

                        {/* Email */}
                        <div className="flex flex-col gap-2 px-2 sm:px-4 py-2">
                            <label className="flex flex-col w-full">
                                <p className="text-(--color-text) text-base font-medium pb-2">
                                    Email
                                </p>
                                <input
                                    type="email"
                                    placeholder="your.email@university.edu"
                                    className="form-input w-full rounded-lg border border-(--color-border)
                             bg-(--color-bg) text-(--color-text)
                             placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border)
                             h-12 sm:h-14 p-3 text-base"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </label>
                        </div>

                        {/* Password */}
                        <div className="flex flex-col gap-2 px-2 sm:px-4 py-2">
                            <label className="flex flex-col w-full">
                                <p className="text-(--color-text) text-base font-medium pb-2">
                                    Password
                                </p>
                                <input
                                    type="password"
                                    placeholder="Enter a secure password"
                                    className="form-input w-full rounded-lg border border-(--color-border)
                             bg-(--color-bg) text-(--color-text)
                             placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border)
                             h-12 sm:h-14 p-3 text-base"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </label>
                        </div>

                        {/* Confirm Password */}
                        <div className="flex flex-col gap-2 px-2 sm:px-4 py-2">
                            <label className="flex flex-col w-full">
                                <p className="text-(--color-text) text-base font-medium pb-2">
                                    Confirm Password
                                </p>
                                <input
                                    type="password"
                                    placeholder="Re-enter your password"
                                    className="form-input w-full rounded-lg border border-(--color-border)
                             bg-(--color-bg) text-(--color-text)
                             placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border)
                             h-12 sm:h-14 p-3 text-base"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                />
                            </label>
                        </div>

                        {/* Submit */}
                        <div className="flex px-2 sm:px-4 py-4">
                            <button
                                type="submit"
                                className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                           bg-(--color-bg-button-primary) text-(--color-text-on-primary)
                           text-sm font-bold tracking-wide hover:opacity-90 transition"
                            >
                                Sign Up
                            </button>
                        </div>
                    </form>

                    {/* Alternative signups */}
                    <p className="text-(--color-text-muted) text-sm text-center pb-2 pt-1">
                        Or sign up with
                    </p>

                    <div className="flex flex-wrap justify-center gap-3 px-4 py-3">
                        <button
                            onClick={handleSSORegister}
                            className="flex-1 min-w-[140px] sm:min-w-40 rounded-lg h-12 sm:h-14
                         bg-(--color-bg-button) text-(--color-text)
                         text-sm font-bold tracking-wide hover:opacity-90 transition"
                        >
                            University SSO
                        </button>
                        <button
                            onClick={handleGitHubRegister}
                            className="flex-1 min-w-[140px] sm:min-w-40 rounded-lg h-12 sm:h-14
                         bg-(--color-bg-button) text-(--color-text)
                         text-sm font-bold tracking-wide hover:opacity-90 transition"
                        >
                            GitHub
                        </button>
                    </div>

                    {/* Link to login */}
                    <button
                        onClick={() => navigateTo('login')}
                        className="text-(--color-text-muted) text-sm text-center underline pt-4 cursor-pointer"
                    >
                        Already have an account? Log in
                    </button>
                </div>
            </div>
        </div>
    );
}