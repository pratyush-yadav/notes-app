
import { useState } from "react";
import { loginUser } from "../services/authApi";

function Login({ onLogin, onSwitchToRegister }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const data = await loginUser({ email, password });
            onLogin(data.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-card">
            <div className="auth-heading">
                <h2>Welcome back</h2>
                <p>Sign in to continue to your notes.</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="login-email">Email address</label>
                    <input
                        id="login-email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="login-password">Password</label>
                    <input
                        id="login-password"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </div>

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Logging in..." : "Sign In"}
                </button>
            </form>

            <p className="auth-switch">
                Don't have an account?{" "}
                <button type="button" onClick={onSwitchToRegister}>
                    Create an account
                </button>
            </p>
        </div>
    );
}

export default Login;
