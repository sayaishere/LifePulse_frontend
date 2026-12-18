import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, AlertTriangle, ShieldCheck, CheckCircle2, XCircle, Trash2, Search, RefreshCw, Clock, X } from 'lucide-react';
import { fetchDonors, getBloodRequests, updateBloodRequestStatus } from '../../services/api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://lifepulse-backend-s4z9.onrender.com/api';

function AdminDashboard() {
    const navigate = useNavigate();
    const [requests, setRequests] = useState([]);
    const [donors, setDonors] = useState([]);
    const [donorSearch, setDonorSearch] = useState('');
    const [appliedDonorSearch, setAppliedDonorSearch] = useState('');
    const [loading, setLoading] = useState(true);

    const handleLogout = () => {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        navigate('/login');
    };

    const loadDashboardData = async () => {
        try {
            const [donorRes, requestRes] = await Promise.all([
                fetchDonors({ includeCooldown: 'true' }),
                getBloodRequests()
            ]);
            setDonors(Array.isArray(donorRes.data) ? donorRes.data : []);
            setRequests(Array.isArray(requestRes.data) ? requestRes.data : []);
        } catch (err) {
            console.error('Error loading admin dashboard:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboardData();

        // Auto-sync live updates across tabs without manual refresh
        const pollInterval = setInterval(() => {
            loadDashboardData();
        }, 3000);

        const handleWindowFocus = () => {
            loadDashboardData();
        };

        window.addEventListener('focus', handleWindowFocus);

        return () => {
            clearInterval(pollInterval);
            window.removeEventListener('focus', handleWindowFocus);
        };
    }, []);

    const handleStatusChange = async (id, newStatus) => {
        try {
            const res = await updateBloodRequestStatus(id, newStatus);
            if (res.data?.request) {
                setRequests((prev) =>
                    prev.map((r) => (r._id === id ? res.data.request : r))
                );
                if (newStatus === 'Completed') {
                    loadDashboardData();
                }
            }
        } catch (err) {
            console.error('Error updating request status:', err);
            alert('Failed to update status.');
        }
    };

    const handleDeleteRequest = async (id, patientName) => {
        if (!window.confirm(`Delete blood request for "${patientName}"?`)) return;
        try {
            await axios.delete(`${API_BASE_URL}/requests/${id}`);
            setRequests((prev) => prev.filter((r) => r._id !== id));
        } catch (err) {
            console.error('Error deleting request:', err);
            alert('Failed to delete blood request.');
        }
    };

    const handleToggleDonorAvailability = async (donor) => {
        if (isInCooldown(donor.lastDonationDate)) return;
        try {
            const nextState = donor.isAvailable === false ? true : false;
            const res = await axios.put(`${API_BASE_URL}/donors/${donor._id}/availability`, {
                isAvailable: nextState
            });
            if (res.data?.user) {
                setDonors((prev) =>
                    prev.map((d) => (d._id === donor._id ? res.data.user : d))
                );
            }
        } catch (err) {
            console.error('Error toggling donor availability:', err);
            alert('Failed to update donor status.');
        }
    };

    const handleDeleteDonor = async (id, name) => {
        if (!window.confirm(`Remove user "${name}" from LifePulse?`)) return;
        try {
            await axios.delete(`${API_BASE_URL}/donors/${id}`);
            setDonors((prev) => prev.filter((d) => d._id !== id));
        } catch (err) {
            console.error('Error deleting user:', err);
            alert('Failed to remove user.');
        }
    };

    const handleDonorSearchSubmit = (e) => {
        e.preventDefault();
        setAppliedDonorSearch(donorSearch.trim());
    };

    const handleClearDonorSearch = () => {
        setDonorSearch('');
        setAppliedDonorSearch('');
    };

    const activeRequestsCount = requests.filter((r) =>
        ['Pending', 'Accepted'].includes(r.status || 'Pending')
    ).length;

    const eligibleDonorsCount = donors.filter((d) => d.isAvailable !== false).length;
    const verifiedPercentage = donors.length > 0
        ? `${Math.round((eligibleDonorsCount / donors.length) * 100)}%`
        : '0%';

    const getStatusBadgeStyle = (status) => {
        switch (status) {
            case 'Accepted':
                return 'bg-sky-950 text-sky-400';
            case 'Completed':
                return 'bg-emerald-950 text-emerald-400';
            case 'Cancelled':
                return 'bg-red-950 text-red-400';
            case 'Expired':
                return 'bg-zinc-800 text-zinc-400';
            default:
                return 'bg-amber-950 text-amber-400';
        }
    };

    const isInCooldown = (lastDonationDate) => {
        if (!lastDonationDate) return false;
        const diff = Date.now() - new Date(lastDonationDate).getTime();
        return diff < 90 * 24 * 60 * 60 * 1000;
    };

    const filteredDonors = donors.filter((d) => {
        const q = appliedDonorSearch.toLowerCase();
        if (!q) return true;
        return (
            String(d.name || '').toLowerCase().includes(q) ||
            String(d.bloodGroup || '').toLowerCase() === q ||
            String(d.location || '').toLowerCase().includes(q) ||
            String(d.phone || '').toLowerCase().includes(q)
        );
    });

    return (
        <div className="min-h-screen bg-[#0f0f11] text-white p-6">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Top Header */}
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                    <div>
                        <h1 className="text-2xl font-bold">Admin Management Dashboard</h1>
                        <p className="text-xs text-zinc-400 mt-0.5">LifePulse System Overview & Operations</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="text-xs text-zinc-400 hover:text-white transition cursor-pointer"
                    >
                        Sign Out →
                    </button>
                </div>

                {/* Analytics Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#16161c] border border-zinc-800 rounded-xl p-4 flex items-center gap-4">
                        <div className="p-3 bg-red-950 text-red-500 rounded-lg"><Users size={24} /></div>
                        <div>
                            <h4 className="text-2xl font-bold">{loading ? '...' : donors.length}</h4>
                            <p className="text-xs text-zinc-400">Total Registered Donors</p>
                        </div>
                    </div>

                    <div className="bg-[#16161c] border border-zinc-800 rounded-xl p-4 flex items-center gap-4">
                        <div className="p-3 bg-red-950 text-red-500 rounded-lg"><AlertTriangle size={24} /></div>
                        <div>
                            <h4 className="text-2xl font-bold">{loading ? '...' : activeRequestsCount}</h4>
                            <p className="text-xs text-zinc-400">Active Requests Today</p>
                        </div>
                    </div>

                    <div className="bg-[#16161c] border border-zinc-800 rounded-xl p-4 flex items-center gap-4">
                        <div className="p-3 bg-emerald-950 text-emerald-400 rounded-lg"><ShieldCheck size={24} /></div>
                        <div>
                            <h4 className="text-2xl font-bold">{loading ? '...' : verifiedPercentage}</h4>
                            <p className="text-xs text-zinc-400">Verified Donors</p>
                        </div>
                    </div>
                </div>

                {/* Requests Management Table */}
                <div className="bg-[#16161c] border border-zinc-800 rounded-2xl p-5">
                    <h3 className="text-base font-bold mb-4">Manage Emergency Blood Requests</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#0f0f13] text-zinc-400 border-b border-zinc-800">
                                <tr>
                                    <th className="p-3">Patient</th>
                                    <th className="p-3">Blood Group</th>
                                    <th className="p-3">Hospital</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/60">
                                {requests.length === 0 && !loading ? (
                                    <tr>
                                        <td colSpan="5" className="p-6 text-center text-zinc-500">
                                            No emergency blood requests found.
                                        </td>
                                    </tr>
                                ) : (
                                    requests.map((r) => {
                                        const currentStatus = r.status || 'Pending';
                                        return (
                                            <tr key={r._id} className="hover:bg-zinc-900/50">
                                                <td className="p-3 font-semibold">{r.patientName}</td>
                                                <td className="p-3 font-bold text-red-500">{r.bloodGroup}</td>
                                                <td className="p-3 text-zinc-400">{r.hospitalName}</td>
                                                <td className="p-3">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadgeStyle(currentStatus)}`}>
                                                        {currentStatus}
                                                    </span>
                                                </td>
                                                <td className="p-3 text-right space-x-2">
                                                    {currentStatus !== 'Completed' && currentStatus !== 'Cancelled' && currentStatus !== 'Expired' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusChange(r._id, 'Completed')}
                                                            title="Mark Completed"
                                                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded text-[11px] font-semibold transition inline-flex items-center gap-1 cursor-pointer"
                                                        >
                                                            <CheckCircle2 size={12} /> Complete
                                                        </button>
                                                    )}
                                                    {currentStatus !== 'Cancelled' && currentStatus !== 'Completed' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusChange(r._id, 'Cancelled')}
                                                            title="Cancel Request"
                                                            className="bg-zinc-800 hover:bg-red-950 hover:text-red-400 text-zinc-400 p-1 rounded transition inline-flex items-center cursor-pointer"
                                                        >
                                                            <XCircle size={14} />
                                                        </button>
                                                    )}
                                                    {currentStatus !== 'Expired' && currentStatus !== 'Completed' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusChange(r._id, 'Expired')}
                                                            title="Mark Expired"
                                                            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-400 p-1 rounded transition inline-flex items-center cursor-pointer"
                                                        >
                                                            <Clock size={14} />
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteRequest(r._id, r.patientName)}
                                                        title="Delete Request"
                                                        className="bg-zinc-800 hover:bg-red-950 hover:text-red-400 text-zinc-400 p-1 rounded transition inline-flex items-center cursor-pointer"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Manage Donors & Users Table */}
                <div className="bg-[#16161c] border border-zinc-800 rounded-2xl p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <h3 className="text-base font-bold">Manage Donors & Users</h3>
                        <form onSubmit={handleDonorSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
                            <div className="relative flex-1 sm:w-64">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder="Search name, group, location..."
                                    value={donorSearch}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setDonorSearch(val);
                                        if (!val.trim()) setAppliedDonorSearch('');
                                    }}
                                    className="w-full bg-[#0f0f13] border border-zinc-800 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500"
                                />
                                {donorSearch && (
                                    <button
                                        type="button"
                                        onClick={handleClearDonorSearch}
                                        title="Clear search"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                                    >
                                        <X size={13} />
                                    </button>
                                )}
                            </div>
                            <button
                                type="submit"
                                className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                                <Search size={12} /> Search
                            </button>
                        </form>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#0f0f13] text-zinc-400 border-b border-zinc-800">
                                <tr>
                                    <th className="p-3">Donor / User</th>
                                    <th className="p-3">Blood Group</th>
                                    <th className="p-3">Location</th>
                                    <th className="p-3">Contact</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/60">
                                {filteredDonors.length === 0 && !loading ? (
                                    <tr>
                                        <td colSpan="6" className="p-6 text-center text-zinc-500">
                                            No registered donors or users found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredDonors.map((d) => {
                                        const cooldown = isInCooldown(d.lastDonationDate);
                                        const active = d.isAvailable !== false && !cooldown;
                                        return (
                                            <tr key={d._id} className="hover:bg-zinc-900/50">
                                                <td className="p-3">
                                                    <div className="font-semibold">{d.name}</div>
                                                    <div className="text-[11px] text-zinc-500">{d.email}</div>
                                                </td>
                                                <td className="p-3 font-bold text-red-500">{d.bloodGroup}</td>
                                                <td className="p-3 text-zinc-400">{d.location}</td>
                                                <td className="p-3 text-zinc-400">{d.phone}</td>
                                                <td className="p-3">
                                                    {cooldown ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-400">
                                                            90-Day Cooldown
                                                        </span>
                                                    ) : active ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400">
                                                            Available
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-zinc-400">
                                                            Unavailable
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-right space-x-2">
                                                    <button
                                                        type="button"
                                                        disabled={cooldown}
                                                        onClick={() => handleToggleDonorAvailability(d)}
                                                        title={
                                                            cooldown
                                                                ? 'Locked during 90-day medical cooldown'
                                                                : active
                                                                    ? 'Pause Donor'
                                                                    : 'Activate Donor'
                                                        }
                                                        className={`px-2.5 py-1 rounded text-[11px] font-semibold transition inline-flex items-center gap-1 ${cooldown
                                                            ? 'bg-zinc-900 text-zinc-600 cursor-not-allowed opacity-60'
                                                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer'
                                                            }`}
                                                    >
                                                        <RefreshCw size={11} /> {cooldown ? 'Locked' : active ? 'Pause' : 'Activate'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteDonor(d._id, d.name)}
                                                        title="Delete User"
                                                        className="bg-zinc-800 hover:bg-red-950 hover:text-red-400 text-zinc-400 p-1 rounded transition inline-flex items-center cursor-pointer"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
}

export default AdminDashboard;