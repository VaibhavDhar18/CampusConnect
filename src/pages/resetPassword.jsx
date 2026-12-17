import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { AuthLayout, inputClass, buttonClass } from "../components/AuthLayout.jsx";

// Same rules the server checks at signup and reset.
const PASSWORD_RULES = [
    ["At least 6 characters", (p) => p.length >= 6],
    ["An uppercase letter", (p) => /[A-Z]/.test(p)],
    ["A lowercase letter", (p) => /[a-z]/.test(p)],
    ["A number", (p) => /[0-9]/.test(p)],
];

// Step 2: opened from the emailed link (/reset-password?token=...). Sets the new password.
export function ResetPassword() {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");

    const rulesMet = PASSWORD_RULES.every(([, check]) => check(password));

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        if (!rulesMet) return setError("Your new password doesn't meet all the rules yet.");
        if (password !== confirm) return setError("The two passwords don't match.");
        setSaving(true);
        try {
            await api.post("/reset-password", { token, password });
            setDone(true);
        } catch (err) {
            setError(err.response?.data?.message || "Could not reset your password. Is the server running?");
        } finally {
            setSaving(false);
        }
    }

    if (!token) {
        return (
            <AuthLayout title="Reset password">
                <p className="text-gray-700 mb-4">This reset link is incomplete. Open the link from your email again, or ask for a new one.</p>
                <Link to="/forgot-password" className="text-blue-700 hover:underline">Get a new reset link</Link>
            </AuthLayout>
        );
    }

    if (done) {
        return (
            <AuthLayout title="Password updated">
                <p role="status" className="bg-green-50 border border-green-200 rounded-lg p-4 text-gray-700 mb-6">
                    Your password has been changed. For safety, you've been logged out everywhere else.
                </p>
                <Link to="/signin" className={`${buttonClass} block text-center`}>Go to login</Link>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Choose a new password">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="new-password" className="block text-gray-700 mb-1">New password</label>
                    <input
                        id="new-password"
                        type="password"
                        autoComplete="new-password"
                        maxLength={72}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputClass}
                        aria-describedby="password-rules"
                    />
                </div>
                <ul id="password-rules" className="text-sm space-y-1 pl-2">
                    {PASSWORD_RULES.map(([label, check]) => {
                        const ok = check(password);
                        return (
                            <li key={label} className={ok ? "text-green-700" : "text-gray-500"}>
                                {ok ? "✓" : "○"} {label}
                            </li>
                        );
                    })}
                </ul>
                <div>
                    <label htmlFor="confirm-password" className="block text-gray-700 mb-1">Confirm new password</label>
                    <input
                        id="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        maxLength={72}
                        value={confirm}
                        onChange={(e) => setConfirm(e.target.value)}
                        className={inputClass}
                    />
                </div>
                {error && (
                    <div role="alert" className="text-red-600 text-sm font-medium">
                        {error}
                        {error.startsWith("This reset link") && (
                            <>
                                {" "}
                                <Link to="/forgot-password" className="text-blue-700 underline">Get a new link</Link>
                            </>
                        )}
                    </div>
                )}
                <button type="submit" disabled={saving} className={buttonClass}>
                    {saving ? "Saving..." : "Save new password"}
                </button>
            </form>
            <div className="mt-6 text-center">
                <Link to="/signin" className="text-blue-700 hover:underline">Back to login</Link>
            </div>
        </AuthLayout>
    );
}
