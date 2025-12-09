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
