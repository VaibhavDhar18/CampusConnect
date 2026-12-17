import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { AuthLayout, inputClass, buttonClass } from "../components/AuthLayout.jsx";

// Step 1 of resetting a password: ask for the email and send a reset link to it.
export function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [sending, setSending] = useState(false);
    const [sentMessage, setSentMessage] = useState("");
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setSending(true);
        setError("");
        try {
            const res = await api.post("/forgot-password", { username: email });
            setSentMessage(res.data.message);
        } catch (err) {
            setError(err.response?.data?.message || "Could not send the reset link. Is the server running?");
        } finally {
            setSending(false);
        }
    }

    return (
        <AuthLayout title="Forgot password">
            {sentMessage ? (
                <div role="status" className="space-y-4 text-gray-700">
                    <p className="bg-green-50 border border-green-200 rounded-lg p-4">{sentMessage}</p>
                    <p className="text-sm">
                        The link expires in 15 minutes. Can't find the email? Check your Spam folder.
                    </p>
                    <button type="button" onClick={() => setSentMessage("")} className="text-sm text-blue-600 hover:underline">
                        Send it again
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <p className="text-gray-600 text-sm">
                        Enter the email you signed up with and we'll send you a link to choose a new password.
                    </p>
                    <div>
                        <label htmlFor="forgot-email" className="block text-gray-700 mb-1">Email</label>
                        <input
                            id="forgot-email"
                            type="email"
                            required
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="username@gmail.com"
                            className={inputClass}
                        />
                    </div>
                    {error && <p role="alert" className="text-red-600 text-sm font-medium">{error}</p>}
                    <button type="submit" disabled={sending} className={buttonClass}>
                        {sending ? "Sending..." : "Send reset link"}
                    </button>
                </form>
            )}
            <div className="mt-6 text-center">
                <Link to="/signin" className="text-blue-700 hover:underline">Back to login</Link>
            </div>
        </AuthLayout>
    );
}
