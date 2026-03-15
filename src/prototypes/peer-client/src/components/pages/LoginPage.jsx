import { useState } from "react";
import { useNavigation } from "../../context/NavigationContext";
import { api } from "../../api/client";
import SmartButton from "../../components/SmartButton";

export default function LoginPage() {
    const { navigateTo, setIsLoggedIn, setUserRole, setCurrentUser, currentParams } = useNavigation();

    // ----------------------
    // STATE
    // ----------------------
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [step, setStep] = useState("login"); // "login" or "mfa"
    const [mfaToken, setMfaToken] = useState(null);
    const [mfaCode, setMfaCode] = useState("");

    const [error, setError] = useState(null);

    const redirectAfterLogin = () => {
        const redirect = currentParams?.get("redirect");
        navigateTo(redirect ? decodeURIComponent(redirect) : "groups");
    };

    // ----------------------
    // LOGIN HANDLER (STEP 1)
    // ----------------------
    const handleLogin = async (e) => {
        e.preventDefault();
        setError(null);

        try {
            const res = await api("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });

            if (res.status === "MFA_REQUIRED") {
                setMfaToken(res.mfaToken);
                setStep("mfa");   // Switch to MFA screen
                return;
            }

            // MFA Bypass success
            if (res.ok) {
                setIsLoggedIn(true);
                setUserRole(res.user?.role || "user");
                setCurrentUser(res.user || null);
                redirectAfterLogin();
                return;
            }
        } catch (err) {
            setError(err.message);
        }
    };

    // ----------------------
    // VERIFY MFA CODE (STEP 2)
    // ----------------------
    const handleVerifyMfa = async (e) => {
        e.preventDefault();
        setError(null);

        try {
            const res = await api("/api/auth/mfa/verify", {
                method: "POST",
                body: JSON.stringify({ code: mfaCode, mfaToken }),
            });

            setIsLoggedIn(true);
            setUserRole(res.user?.role || "user");
            setCurrentUser(res.user || null);
            redirectAfterLogin();
 
        } catch (err) {
            setError(err.message);
        }
    };

    async function handleResend() {
        try {
            await api("/api/auth/mfa/resend", {
            method: "POST",
            body: JSON.stringify({ mfaToken }),
            });
        } catch (err) {
            setError(err.message);
        }
        }


    // ----------------------
    // OPTIONAL: SSO placeholders
    // ----------------------
    const handleSSOLogin = () => console.log("University SSO login");
    const handleGitHubLogin = () => console.log("GitHub login");


    // ======================================================
    // UI: SWITCH BETWEEN LOGIN SCREEN AND MFA SCREEN
    // ======================================================
    return (
        <>
            <div className="w-full max-w-md mx-auto px-6 py-12">
                <div className="bg-(--color-bg-card) border border-(--color-border) p-8 shadow-sm rounded-sm">
                    
                    {/* ====================== LOGIN SCREEN ====================== */}
                    {step === "login" && (
                        <>
                            <div className="mb-8 text-center">
                                <h2 className="text-3xl font-medium tracking-tight text-(--color-text-strong) mb-2">
                                    Welcome Back
                                </h2>
                                <p className="text-(--color-text-muted) text-sm">Sign in to access your account.</p>
                            </div>

                            {error && (
                                <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-sm text-center">
                                    <p className="text-red-500 text-xs font-bold uppercase tracking-wide">{error}</p>
                                </div>
                            )}

                            <form onSubmit={handleLogin} className="flex flex-col gap-5">
                                <div>
                                    <label className="block text-(--color-text-muted) text-xs font-bold uppercase tracking-widest mb-2">
                                        Email / Username
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="researcher@university.edu"
                                        className="w-full px-4 py-3 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className="block text-(--color-text-muted) text-xs font-bold uppercase tracking-widest mb-2">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Enter your password..."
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
                                </div>

                                <div className="pt-2">
                                    <SmartButton
                                        type="submit"
                                        className="w-full py-4 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[13px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all shadow-md flex items-center justify-center gap-2"
                                    >
                                        <span className="material-symbols-rounded text-[18px]">login</span>
                                        Login
                                    </SmartButton>
                                </div>
                            </form>

                            <div className="mt-8 text-center pt-6 border-t border-(--color-border)">
                                <button
                                    onClick={() => navigateTo("register")}
                                    className="text-(--color-text-muted) hover:text-accent text-xs font-mono transition-colors"
                                >
                                    NO ACCOUNT? <span className="underline">REGISTER</span>
                                </button>
                            </div>
                        </>
                    )}

                    {/* ====================== MFA SCREEN ====================== */}
                    {step === "mfa" && (
                        <>
                            <div className="mb-8 text-center">
                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent/10 text-accent mb-4">
                                    <span className="material-symbols-rounded text-2xl">lock</span>
                                </div>
                                <h2 className="text-2xl font-bold tracking-tight text-(--color-text-strong) mb-2">
                                    MFA Required
                                </h2>
                                <p className="text-(--color-text-muted) text-sm">
                                    Enter the 6-digit code sent to <br/><span className="text-(--color-text-strong) font-mono">{email}</span>
                                </p>
                            </div>

                            {error && (
                                <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-sm text-center">
                                    <p className="text-red-500 text-xs font-bold uppercase tracking-wide">{error}</p>
                                </div>
                            )}

                            <form onSubmit={handleVerifyMfa} className="flex flex-col gap-5">
                                <div>
                                    <input
                                        type="text"
                                        maxLength="6"
                                        placeholder="000000"
                                        className="w-full px-4 py-4 bg-(--color-bg-muted) border border-(--color-border) text-(--color-text-strong) text-center text-2xl font-mono tracking-[0.5em] rounded-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder:text-(--color-text-tertiary)"
                                        value={mfaCode}
                                        onChange={(e) => setMfaCode(e.target.value)}
                                        autoFocus
                                    />
                                </div>

                                <div className="pt-2">
                                    <SmartButton
                                        type="submit"
                                        className="w-full py-4 bg-(--color-bg-inverted) text-(--color-text-inverted) text-[13px] font-bold uppercase tracking-widest rounded-sm hover:bg-(--color-bg-inverted-hover) transition-all shadow-md"
                                    >
                                        Verify
                                    </SmartButton>
                                </div>
                            </form>
                            
                            <div className="flex flex-col items-center gap-4 mt-8 pt-6 border-t border-(--color-border)">
                                <SmartButton
                                    onClick={handleResend}
                                    cooldownSeconds={10}
                                    className="text-(--color-text-muted) hover:text-(--color-text-strong) text-xs font-bold uppercase tracking-widest transition-colors"
                                >
                                    Resend Code
                                </SmartButton>

                                <button
                                    onClick={() => setStep("login")}
                                    className="text-(--color-text-tertiary) hover:text-(--color-text-muted) text-[10px] font-mono transition-colors"
                                >
                                    ← RETURN TO LOGIN
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
