
import { useState } from "react";
import { registerUser } from "../services/authApi";

function Register({ onRegister, onSwitchToLogin }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const data = await registerUser({
                name,
                email,
                password
            });

            onRegister(data.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-card">
            <div className="auth-heading">
                <h2>Create your account</h2>
                <p>Get started with your personal notes.</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
                <div>
                    <label htmlFor="register-name">Full name</label>
                    <input
                        id="register-name"
                        type="text"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="register-email">Email address</label>
                    <input
                        id="register-email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div>
                    <label htmlFor="register-password">Password</label>
                    <input
                        id="register-password"
                        type="password"
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={8}
                        required
                    />
                </div>

                {error && <p className="auth-error">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Creating account..." : "Create Account"}
                </button>
            </form>

            <p className="auth-switch">
                Already have an account?{" "}
                <button type="button" onClick={onSwitchToLogin}>
                    Sign in
                </button>
            </p>
        </div>
    );
}

export default Register;
