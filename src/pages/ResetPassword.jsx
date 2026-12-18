import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const ResetPassword = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [loading, setLoading] = useState(false);

    const handleReset = async (e) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            return setStatus({ type: 'error', message: 'Passwords do not match.' });
        }

        setLoading(true);
        setStatus({ type: '', message: '' });

        try {
            const response = await axios.post(`https://lifepulse-backend-s4z9.onrender.com/api/auth/reset-password/${token}`, { password });
            setStatus({ type: 'success', message: response.data.message });
            setTimeout(() => {
                navigate('/login');
            }, 2500);
        } catch (err) {
            setStatus({
                type: 'error',
                message: err.response?.data?.message || 'Invalid or expired token.'
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-xl">
                <div className="flex items-center justify-center space-x-2 mb-6">
                    <span className="text-red-500 text-3xl">🩸</span>
                    <span className="text-2xl font-bold text-white tracking-wide">LifePulse</span>
                </div>

                <h2 className="text-xl font-semibold text-white text-center mb-2">Create New Password</h2>
                <p className="text-neutral-400 text-sm text-center mb-6">
                    Enter and confirm your new password below.
                </p>

                {status.message && (
                    <div className={`p-3 rounded-lg text-sm mb-5 text-center ${status.type === 'success'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-red-950 text-red-400 border border-red-800'
                        }`}>
                        {status.message}
                    </div>
                )}

                <form onSubmit={handleReset} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">New Password</label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full px-4 py-2.5 bg-neutral-800 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-red-500 text-sm"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">Confirm Password</label>
                        <input
                            type="password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full px-4 py-2.5 bg-neutral-800 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-red-500 text-sm"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg text-sm transition-all duration-200 disabled:opacity-50"
                    >
                        {loading ? 'Updating...' : 'Update Password'}
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <Link to="/login" className="text-xs text-neutral-400 hover:text-white transition">
                        ← Back to Login
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ResetPassword;