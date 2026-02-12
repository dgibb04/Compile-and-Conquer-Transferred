import { useState } from "react";
import { useNavigation } from "../../context/NavigationContext";
import { api } from "../../api/client";
import SmartButton from "../../components/SmartButton";

export default function LoginPage() {
    const { navigateTo, setIsLoggedIn, setUserRole, setCurrentUser } = useNavigation();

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
                navigateTo("testpage");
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
            navigateTo("testpage");
 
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
        <div
            className="relative flex min-h-[calc(100vh-65px)] w-full flex-col bg-(--color-bg) overflow-x-hidden"
            style={{ fontFamily: 'Inter, "Noto Sans", sans-serif' }}
        >
            <div className="flex flex-col items-center justify-start flex-1 px-4 sm:px-10 md:px-20 lg:px-40 py-6 md:py-10">
                <div className="w-full max-w-md bg-transparent flex flex-col py-5">
                    
                    {/* ====================== LOGIN SCREEN ====================== */}
                    {step === "login" && (
                        <>
                            <h2 className="text-(--color-text) text-2xl sm:text-[28px] font-bold leading-tight text-center pb-3 pt-2">
                                Welcome back!
                            </h2>

                            {error && (
                                <p className="text-red-500 text-center pb-2">{error}</p>
                            )}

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
                                    <label className="flex flex-col w-full relative">
                                        <p className="text-(--color-text) text-base font-medium pb-2">
                                            Password
                                        </p>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? "text" : "password"}
                                                placeholder="Enter your password"
                                                className="form-input w-full rounded-lg border border-(--color-border) bg-(--color-bg)
                                        text-(--color-text) placeholder:text-(--color-text-muted)
                                        focus:outline-none focus:border-(--color-border) h-12 sm:h-14 p-3 pr-10 text-base"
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
                                </div>

                                <div className="flex px-2 sm:px-4 py-4">
                                    <SmartButton
                                        type="submit"
                                        className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                                    bg-(--color-bg-button-primary) text-(--color-text-on-primary)
                                    text-sm font-bold tracking-wide hover:opacity-90 transition"
                                    >
                                        Log In
                                    </SmartButton>
                                </div>
                            </form>
                            
                            {/*
                            <p className="text-(--color-text-muted) text-sm text-center pb-2 pt-1">
                                Or continue with
                            </p>

                            <div className="flex flex-wrap justify-center gap-3 px-4 py-3">
                                <SmartButton
                                    onClick={handleSSOLogin}
                                    className="flex-1 min-w-[140px] rounded-lg h-12 sm:h-14
                                bg-(--color-bg-button) text-(--color-text)
                                text-sm font-bold tracking-wide hover:opacity-90 transition"
                                >
                                    University SSO
                                </SmartButton>

                                <SmartButton
                                    onClick={handleGitHubLogin}
                                    className="flex-1 min-w-[140px] rounded-lg h-12 sm:h-14
                                bg-(--color-bg-button) text-(--color-text)
                                text-sm font-bold tracking-wide hover:opacity-90 transition"
                                >
                                    GitHub
                                </SmartButton>
                            </div>
                            */}

                            <SmartButton
                                onClick={() => navigateTo("register")}
                                className="text-(--color-text-muted) text-sm text-center underline pt-4 cursor-pointer"
                            >
                                Don’t have an account? Sign up
                            </SmartButton>
                        </>
                    )}

                    {/* ====================== MFA SCREEN ====================== */}
                    {step === "mfa" && (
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

                            <form onSubmit={handleVerifyMfa} className="flex flex-col w-full">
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
                                            value={mfaCode}
                                            onChange={(e) => setMfaCode(e.target.value)}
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
                                        Verify & Continue
                                    </SmartButton>
                                </div>
                            </form>
                            <div className="flex px-2 sm:px-4 pb-2">
                                <SmartButton
                                    onClick={handleResend}
                                    cooldownSeconds={10}
                                    className="flex items-center justify-center rounded-lg h-12 sm:h-14 w-full
                                    bg-(--color-bg-button) text-(--color-text)
                                    text-sm font-bold tracking-wide hover:opacity-90 transition"
                                >
                                    Resend Code
                                </SmartButton>
                            </div>

                            <SmartButton
                                className="text-(--color-text-muted) text-sm text-center underline pt-2"
                                onClick={() => setStep("login")}
                            >
                                Back to login
                            </SmartButton>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
