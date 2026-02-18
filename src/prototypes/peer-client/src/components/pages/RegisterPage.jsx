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

    return (
        <>
            <div className="w-full max-w-md mx-auto px-6 py-12">
                <div className="bg-(--color-bg-card) border border-(--color-border) p-8 shadow-sm rounded-sm">
                    
                    {/* STEP 1 — REGISTER FORM */}
                    {step === "register" && (
                        <>
                            <div className="mb-8 text-center">
                                <h2 className="text-3xl font-medium tracking-tight text-(--color-text-strong) mb-2">
                                    Register
                                </h2>
                            </div>

                            {/* Error message */}
                            {error && (
                                <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-sm text-center">
                                    <p className="text-red-500 text-xs font-bold uppercase tracking-wide">{error}</p>
                                </div>
                            )}
                            {notice && (
                                <div className="mb-6 p-3 bg-green-500/10 border border-green-500/20 rounded-sm text-center">
                                    <p className="text-green-500 text-xs font-bold uppercase tracking-wide">{notice}</p>
                                </div>
                            )}

                            <form onSubmit={handleRegister} className="flex flex-col gap-5">
                                {/* Name */}
                                <div>
                                    <label className="block text-(--color-text-muted) text-xs font-bold uppercase tracking-widest mb-2">
                                        Full Name
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="John Smith"
                                        className="w-full px-4 py-3 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>

                                {/* Email */}
                                <div>
                                    <label className="block text-(--color-text-muted) text-xs font-bold uppercase tracking-widest mb-2">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        placeholder="you@institution.edu"
                                        className="w-full px-4 py-3 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>

                                {/* Password */}
                                <div>
                                    <label className="block text-(--color-text-muted) text-xs font-bold uppercase tracking-widest mb-2">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Create a strong passphrase"
                                            className="w-full px-4 py-3 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-7 -translate-y-1/2 text-(--color-text-tertiary) hover:text-accent transition-colors cursor-pointer"
                                        >
                                            {showPassword ? (
                                                <span className="material-symbols-rounded text-[18px]">visibility_off</span>
                                            ) : (
                                                <span className="material-symbols-rounded text-[18px]">visibility</span>
                                            )}
                                        </button>
                                    </div>
                                    <p className="text-(--color-text-tertiary) text-[12px] mt-2 font-mono">
                                        Required: 12+ characters, mix of case, numbers & symbols.
                                    </p>
                                </div>

                                {/* Confirm Password */}
                                <div>
                                    <label className="block text-(--color-text-muted) text-xs font-bold uppercase tracking-widest mb-2">
                                        Confirm Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showConfirmPassword ? "text" : "password"}
                                            placeholder="Confirm passphrase"
                                            className="w-full px-4 py-3 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-7 -translate-y-1/2 text-(--color-text-tertiary) hover:text-accent transition-colors cursor-pointer"
                                        >
                                            {showConfirmPassword ? (
                                                <span className="material-symbols-rounded text-[18px]">visibility_off</span>
                                            ) : (
                                                <span className="material-symbols-rounded text-[18px]">visibility</span>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Submit */}
                                <div className="pt-2">
                                    <SmartButton
                                        type="submit"
                                        className="w-full py-4 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[13px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all shadow-md flex items-center justify-center gap-2"
                                    >
                                        <span className="material-symbols-rounded text-[18px]">person_add</span>
                                        Create Account
                                    </SmartButton>
                                </div>
                            </form>

                            {/* Link to login */}
                            <div className="mt-8 text-center pt-6 border-t border-(--color-border)">
                                <button
                                    onClick={() => navigateTo('login')}
                                    className="text-(--color-text-muted) hover:text-accent text-xs font-mono transition-colors"
                                >
                                    ALREADY REGISTERED? <span className="underline">LOGIN</span>
                                </button>
                            </div>
                        </>
                    )}
                    {/* END STEP 1 — REGISTER FORM */}

                    {/* STEP 2 — VERIFY EMAIL FORM */}
                    {step === "verify" && (
                        <>
                            <div className="mb-8 text-center">
                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent/10 text-accent mb-4">
                                    <span className="material-symbols-rounded text-2xl">mark_email_read</span>
                                </div>
                                <h2 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-2">
                                    Verify Email
                                </h2>
                                <p className="text-(--color-text-muted) text-sm">
                                    Sent code to <span className="text-(--color-text-strong) font-mono">{email}</span>
                                </p>
                            </div>

                            {error && (
                                <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-sm text-center">
                                    <p className="text-red-500 text-xs font-bold uppercase tracking-wide">{error}</p>
                                </div>
                            )}

                            <form onSubmit={(e) => { e.preventDefault(); handleVerifyCode(); }} className="flex flex-col gap-5">
                                <div>
                                    <input
                                        type="text"
                                        maxLength="6"
                                        placeholder="000000"
                                        className="w-full px-4 py-4 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) text-center text-2xl font-mono tracking-[0.5em] rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                        value={registerCode}
                                        onChange={(e) => setRegisterCode(e.target.value)}
                                        autoFocus
                                    />
                                </div>

                                <div className="pt-2">
                                    <SmartButton
                                        type="submit"
                                        className="w-full py-4 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[13px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all shadow-md"
                                    >
                                        Verify & Create Account
                                    </SmartButton>
                                </div>
                            </form>

                            <div className="flex flex-col items-center gap-4 mt-8 pt-6 border-t border-(--color-border)">
                                <SmartButton
                                    onClick={handleResendCode}
                                    cooldownSeconds={10}
                                    className="text-(--color-text-muted) hover:text-(--color-text-strong) text-xs font-bold uppercase tracking-widest transition-colors"
                                >
                                    Resend Code
                                </SmartButton>

                                <button
                                    onClick={() => setStep("register")}
                                    className="text-(--color-text-tertiary) hover:text-(--color-text-muted) text-[10px] font-mono transition-colors"
                                >
                                    ← BACK TO SIGN UP
                                </button>
                            </div>
                        </>
                    )}
                    {/* END STEP 2 — VERIFY EMAIL FORM */}
                </div>
            </div>
        </>
    );
}