import { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { api } from "../../api/client";
import SmartButton from "../../components/SmartButton";
export default function RegisterPage() {
    
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState("");

    const { navigateTo } = useNavigation();
    const [step, setStep] = useState("register");
    
    // MFA registration fields
    const [registerToken, setRegisterToken] = useState(null);
    const [registerCode, setRegisterCode] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();
        setError(null);
        setNotice("");

        if (password !== confirmPassword) {
            setError("Passwords don't match");
            return;
        }

        try {
            const res = await api("/api/auth/register", {
                method: "POST",
                body: JSON.stringify({ name, email, password }),
            });

            console.log("Register response:", res);

            if (res.status === "VERIFY_EMAIL") {
                setRegisterToken(res.registerToken);
                if (res.code) {
                    setNotice(`Email not sent (dev mode). Use this code to verify: ${res.code}`);
                } else {
                    setNotice("Check your email for the verification code.");
                }
                setStep("verify");
                return;
            }

            setError(res?.error || "Unexpected response from server.");

        } catch (err) {
            console.error(err);
            setError(err.message);
        }
    };

    const handleVerifyCode = async () => {
        setError(null);
        try {
            const res = await api("/api/auth/register/verify", {
                method: "POST",
                body: JSON.stringify({ registerToken, code: registerCode }),
            });

            if (res.success) {
                navigateTo("login");
            }
        } catch (err) {
            setError(err.message);
        }
    };
    const handleResendCode = async () => {
        setError(null);
        try {
            await api("/api/auth/register/resend", {
                method: "POST",
                body: JSON.stringify({ registerToken }),
            });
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
                    {/* STEP 1 — REGISTER FORM */}
                    {step === "register" && (
                        <>
                            <h2 className="text-(--color-text) text-2xl sm:text-[28px] font-bold leading-tight text-center pb-3">
                                Create Account
                            </h2>
                            {/* Error message */}
                            {error && <p className="text-red-500 text-center">{error}</p>}
                            {notice && <p className="text-green-500 text-center text-sm">{notice}</p>}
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
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                placeholder="Enter a secure password"
                                                className="form-input w-full rounded-lg border border-(--color-border)
                             bg-(--color-bg) text-(--color-text)
                             placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border)
                             h-12 sm:h-14 p-3 pr-10 text-base"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-(--color-text-muted) hover:text-(--color-text) cursor-pointer"
                                            >
                                                {showPassword ? (
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                                                    </svg>
                                                ) : (
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </label>
                                    <p className="text-(--color-text-muted) text-xs px-1">
                                        Must be 12+ chars with uppercase, lowercase, number, and special character.
                                    </p>
                                </div>

                                {/* Confirm Password */}
                                <div className="flex flex-col gap-2 px-2 sm:px-4 py-2">
                                    <label className="flex flex-col w-full">
                                        <p className="text-(--color-text) text-base font-medium pb-2">
                                            Confirm Password
                                        </p>
                                        <div className="relative">
                                            <input
                                                type={showConfirmPassword ? "text" : "password"}
                                                placeholder="Re-enter your password"
                                                className="form-input w-full rounded-lg border border-(--color-border)
                             bg-(--color-bg) text-(--color-text)
                             placeholder:text-(--color-text-muted)
                             focus:outline-none focus:border-(--color-border)
                             h-12 sm:h-14 p-3 pr-10 text-base"
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-(--color-text-muted) hover:text-(--color-text) cursor-pointer"
                                            >
                                                {showConfirmPassword ? (
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                                                    </svg>
                                                ) : (
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </label>
                                </div>

                                {/* Submit */}
                                <div className="flex px-2 sm:px-4 py-4">
                                    <SmartButton
                                        type="submit"
                                        className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                           bg-(--color-bg-button-primary) text-(--color-text-on-primary)
                           text-sm font-bold tracking-wide hover:opacity-90 transition"
                                    >
                                        Sign Up
                                    </SmartButton>
                                </div>
                            </form>

                            {/* Alternative signups 
                            <p className="text-(--color-text-muted) text-sm text-center pb-2 pt-1">
                                Or sign up with
                            </p>

                            <div className="flex flex-wrap justify-center gap-3 px-4 py-3">
                                <SmartButton
                                    onClick={handleSSORegister}
                                    className="flex-1 min-w-[140px] sm:min-w-40 rounded-lg h-12 sm:h-14
                         bg-(--color-bg-button) text-(--color-text)
                         text-sm font-bold tracking-wide hover:opacity-90 transition"
                                >
                                    University SSO
                                </SmartButton>
                                <SmartButton
                                    onClick={handleGitHubRegister}
                                    className="flex-1 min-w-[140px] sm:min-w-40 rounded-lg h-12 sm:h-14
                         bg-(--color-bg-button) text-(--color-text)
                         text-sm font-bold tracking-wide hover:opacity-90 transition"
                                >
                                    GitHub
                                </SmartButton>
                            </div>
                            */}

                            {/* Link to login */}
                            <SmartButton
                                onClick={() => navigateTo('login')}
                                className="text-(--color-text-muted) text-sm text-center underline pt-4 cursor-pointer"
                            >
                                Already have an account? Log in
                            </SmartButton>
                        </>
                    )}
                    {/* END STEP 1 — REGISTER FORM */}

                    {/* STEP 2 — VERIFY EMAIL FORM */}
                    {step === "verify" && (
                        <>
                            <h2 className="text-(--color-text) text-2xl sm:text-[28px] font-bold leading-tight text-center pb-3 pt-2">
                                Enter Verification Code
                            </h2>

                            <p className="text-(--color-text-muted) text-center pb-2">
                                We sent a 6-digit code to <strong>{email}</strong>
                            </p>

                            {error && (
                                <p className="text-red-500 text-center pb-2">{error}</p>
                            )}

                            <form onSubmit={(e) => { e.preventDefault(); handleVerifyCode(); }} className="flex flex-col w-full">
                                <div className="flex flex-col gap-2 px-2 sm:px-4 py-3">
                                    <label className="flex flex-col w-full">
                                        <p className="text-(--color-text) text-base font-medium pb-2">
                                            Verification Code
                                        </p>
                                        <input
                                            type="text"
                                            maxLength="6"
                                            placeholder="123456"
                                            className="form-input w-full rounded-lg border border-(--color-border) bg-(--color-bg)
                                    text-(--color-text) placeholder:text-(--color-text-muted)
                                    h-12 sm:h-14 p-3 text-base"
                                            value={registerCode}
                                            onChange={(e) => setRegisterCode(e.target.value)}
                                        />
                                    </label>
                                </div>

                                <div className="flex px-2 sm:px-4 py-4">
                                    <SmartButton
                                        type="submit"
                                        className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                                bg-(--color-bg-button-primary) text-(--color-text-on-primary)
                                text-sm font-bold tracking-wide hover:opacity-90 transition"
                                    >
                                        Verify & Create Account
                                    </SmartButton>
                                </div>
                            </form>

                            <div className="flex px-2 sm:px-4 pb-2">
                                <SmartButton
                                    onClick={handleResendCode}
                                    cooldownSeconds={10}
                                    className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full bg-(--color-bg-button)
                                text-(--color-text) text-sm font-bold tracking-wide hover:opacity-90 transition"
                                >
                                    Resend Code
                                </SmartButton>
                            </div>

                            <SmartButton
                                className="text-(--color-text-muted) text-sm text-center underline pt-2"
                                onClick={() => setStep("register")}
                                disableCooldown
                            >
                                Back to sign up
                            </SmartButton>
                        </>
                    )}
                    {/* END STEP 2 — VERIFY EMAIL FORM */}
                </div>
            </div>
        </div>
    );
}