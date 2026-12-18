import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import CallDonorButton from '../../components/CallDonorButton';
import HospitalTransportActions from '../../components/HospitalTransportActions';
import {
    MapPin,
    Search,
    ShieldCheck,
    Clock,
    AlertTriangle,
    Building2,
    RotateCcw,
    UserX,
    FileQuestion,
    CheckCircle2,
    Sparkles,
    Check,
    X
} from 'lucide-react';
import {
    getBloodRequests,
    fetchDonors,
    fetchCompatibleDonors,
    respondToBloodRequest,
    updateBloodRequestStatus
} from '../../services/api';

const COMPATIBILITY_MAP = {
    'A+': ['A+', 'A-', 'O+', 'O-'],
    'A-': ['A-', 'O-'],
    'B+': ['B+', 'B-', 'O+', 'O-'],
    'B-': ['B-', 'O-'],
    'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    'AB-': ['AB-', 'A-', 'B-', 'O-'],
    'O+': ['O+', 'O-'],
    'O-': ['O-']
};

function FindDonors() {
    const [searchParams] = useSearchParams();

    const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');
    const currentUserId = currentUser.id || currentUser._id;

    // Check if logged-in donor is currently in 90-day cooldown
    const isCurrentUserInCooldown = (() => {
        if (!currentUser.lastDonationDate) return false;
        const diffDays = (Date.now() - new Date(currentUser.lastDonationDate).getTime()) / (1000 * 60 * 60 * 24);
        return diffDays < 90;
    })();

    const [selectedTab, setSelectedTab] = useState('donors');
    const [bloodGroup, setBloodGroup] = useState('');
    const [location, setLocation] = useState('');
    const [appliedFilters, setAppliedFilters] = useState({ bloodGroup: '', location: '' });
    const [selectedBadgeGroup, setSelectedBadgeGroup] = useState('');

    const [donors, setDonors] = useState([]);
    const [compatibleGroups, setCompatibleGroups] = useState([]);
    const [liveRequests, setLiveRequests] = useState([]);
    const [loadingDonors, setLoadingDonors] = useState(true);
    const [loadingRequests, setLoadingRequests] = useState(true);
    const [respondingId, setRespondingId] = useState(null);

    const loadRequests = async () => {
        try {
            const response = await getBloodRequests();
            setLiveRequests(response.data || []);
        } catch (err) {
            console.error("Error fetching live requests:", err);
        } finally {
            setLoadingRequests(false);
        }
    };

    const loadDonors = async (filters = appliedFilters) => {
        setLoadingDonors(true);
        try {
            const params = {};
            if (filters.location?.trim()) params.location = filters.location.trim();

            let response;
            if (filters.bloodGroup && filters.bloodGroup !== 'All Blood Groups') {
                params.bloodGroup = filters.bloodGroup;
                response = await fetchCompatibleDonors(params);

                setDonors(response.data?.donors || []);
                setCompatibleGroups(response.data?.compatibleGroups || []);
                setSelectedBadgeGroup(filters.bloodGroup);
            } else {
                response = await fetchDonors(params);
                setDonors(Array.isArray(response.data) ? response.data : []);
                setCompatibleGroups([]);
                setSelectedBadgeGroup('');
            }
        } catch (err) {
            console.error("Error fetching live donors:", err);
            setDonors([]);
        } finally {
            setLoadingDonors(false);
        }
    };

    // Reads bloodGroup, location, and tab from URL parameters upon arrival
    useEffect(() => {
        const urlBlood = searchParams.get('bloodGroup') || '';
        const urlLoc = searchParams.get('location') || '';
        const urlTab = searchParams.get('tab');

        if (urlTab === 'requests') {
            setSelectedTab('requests');
        } else {
            setSelectedTab('donors');
        }

        setBloodGroup(urlBlood);
        setLocation(urlLoc);

        const initialFilters = { bloodGroup: urlBlood, location: urlLoc };
        setAppliedFilters(initialFilters);
        loadDonors(initialFilters);
        loadRequests();

        // Auto-sync live request updates across tabs (Accepted / Completed / Cancelled)
        const pollInterval = setInterval(() => {
            loadRequests();
        }, 3000);

        const handleWindowFocus = () => {
            loadRequests();
        };

        const handleNewRequest = (event) => {
            if (event.detail && (event.detail._id || event.detail.patientName)) {
                setLiveRequests((prev) => [event.detail, ...prev]);
            } else {
                loadRequests();
            }
            setSelectedTab('requests');
        };

        window.addEventListener('focus', handleWindowFocus);
        window.addEventListener('bloodRequestPosted', handleNewRequest);

        return () => {
            clearInterval(pollInterval);
            window.removeEventListener('focus', handleWindowFocus);
            window.removeEventListener('bloodRequestPosted', handleNewRequest);
        };
    }, [searchParams]);

    const handleApplyFilters = (e) => {
        e.preventDefault();
        const nextFilters = { bloodGroup, location: location.trim() };
        setAppliedFilters(nextFilters);
        loadDonors(nextFilters);
    };

    const handleResetFilters = () => {
        setBloodGroup('');
        setLocation('');
        setSelectedBadgeGroup('');
        const resetFilters = { bloodGroup: '', location: '' };
        setAppliedFilters(resetFilters);
        loadDonors(resetFilters);
    };

    const handleRespondRequest = async (requestId, action) => {
        if (!currentUserId || respondingId) return;
        setRespondingId(requestId);
        try {
            const res = await respondToBloodRequest(requestId, {
                donorId: currentUserId,
                donorName: currentUser.name,
                donorPhone: currentUser.phone,
                donorEmail: currentUser.email,
                action
            });

            if (res.data?.request) {
                setLiveRequests((prev) =>
                    prev.map((item) => (item._id === requestId ? res.data.request : item))
                );
            }
        } catch (err) {
            console.error(`Error ${action}ing request:`, err);
            alert(err.response?.data?.message || `Could not ${action} request.`);
        } finally {
            setRespondingId(null);
        }
    };

    const handleRecipientStatusUpdate = async (requestId, status) => {
        if (!currentUserId || respondingId) return;
        setRespondingId(requestId);
        try {
            const res = await updateBloodRequestStatus(requestId, status);
            if (res.data?.request) {
                setLiveRequests((prev) =>
                    prev.map((item) => (item._id === requestId ? res.data.request : item))
                );
                if (status === 'Completed') {
                    localStorage.setItem('lifepulse_donation_completed', JSON.stringify({
                        requestId,
                        timestamp: Date.now()
                    }));
                }
            }
        } catch (err) {
            console.error(`Error marking request ${status}:`, err);
            alert(err.response?.data?.message || `Could not mark request as ${status}.`);
        } finally {
            setRespondingId(null);
        }
    };

    const displayedDonors = donors.filter((donor) => {
        if (!selectedBadgeGroup || selectedBadgeGroup === 'ALL') {
            return true;
        }
        return donor.bloodGroup === selectedBadgeGroup;
    });

    const filteredRequests = liveRequests.filter((req) => {
        if (['Cancelled', 'Expired'].includes(req.status)) return false;
        const matchesBlood = appliedFilters.bloodGroup
            ? req.bloodGroup === appliedFilters.bloodGroup
            : true;
        const matchesLocation = appliedFilters.location
            ? (req.location?.toLowerCase().includes(appliedFilters.location.toLowerCase()) ||
                req.hospitalName?.toLowerCase().includes(appliedFilters.location.toLowerCase()))
            : true;
        return matchesBlood && matchesLocation;
    });

    const hasActiveFilters = Boolean(appliedFilters.bloodGroup || appliedFilters.location);

    // Check if logged-in donor already has an active accepted request
    const hasAnyActiveCommitment = liveRequests.some(
        (r) =>
            !['Completed', 'Cancelled', 'Expired'].includes(r.status) &&
            Array.isArray(r.acceptedBy) &&
            r.acceptedBy.some((a) => a.donorId && a.donorId.toString() === String(currentUserId))
    );

    return (
        <div className="max-w-7xl mx-auto px-6 py-8 w-full flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white tracking-tight">Donor & Emergency Directory</h1>
                    <p className="text-xs text-zinc-400 mt-1">
                        Search real-time available donors and active emergency requests
                    </p>
                </div>

                <div className="bg-[#18181c] p-1 rounded-xl border border-zinc-800/80 inline-flex items-center self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setSelectedTab('donors')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${selectedTab === 'donors'
                            ? 'bg-red-600 text-white shadow-md'
                            : 'text-zinc-400 hover:text-white'
                            }`}
                    >
                        Available Donors ({displayedDonors.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setSelectedTab('requests')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${selectedTab === 'requests'
                            ? 'bg-red-600 text-white shadow-md'
                            : 'text-zinc-400 hover:text-white'
                            }`}
                    >
                        Emergency Requests ({filteredRequests.length})
                    </button>
                </div>
            </div>

            <form onSubmit={handleApplyFilters} className="bg-[#18181c] border border-zinc-800/90 rounded-2xl p-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    <div className="md:col-span-5">
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Recipient Blood Group Needed</label>
                        <select
                            value={bloodGroup}
                            onChange={(e) => setBloodGroup(e.target.value)}
                            className="w-full bg-[#111115] border border-zinc-700/80 text-zinc-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-red-500"
                        >
                            <option value="">All Blood Groups</option>
                            <option value="A+">A+</option>
                            <option value="A-">A-</option>
                            <option value="B+">B+</option>
                            <option value="B-">B-</option>
                            <option value="O+">O+</option>
                            <option value="O-">O-</option>
                            <option value="AB+">AB+</option>
                            <option value="AB-">AB-</option>
                        </select>
                    </div>

                    <div className="md:col-span-4">
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Location</label>
                        <input
                            type="text"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="Search district, place, or hospital..."
                            className="w-full bg-[#111115] border border-zinc-700/80 text-zinc-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-red-500"
                        />
                    </div>

                    <div className="md:col-span-3 flex gap-2">
                        <button
                            type="submit"
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                            <Search size={14} /> Apply Filters
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                title="Reset Filters"
                                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1 transition cursor-pointer"
                            >
                                <RotateCcw size={13} /> Reset
                            </button>
                        )}
                    </div>
                </div>

                {appliedFilters.bloodGroup && compatibleGroups.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-zinc-800/80 flex flex-wrap items-center gap-2 text-xs">
                        <span className="flex items-center gap-1 text-emerald-400 font-medium">
                            <Sparkles size={13} /> Click to View Specific Matches:
                        </span>

                        <div className="flex gap-1.5 flex-wrap items-center">
                            {compatibleGroups.map((group) => {
                                const isDirect = group === appliedFilters.bloodGroup;
                                const isSelected = selectedBadgeGroup === group;

                                return (
                                    <button
                                        type="button"
                                        key={group}
                                        onClick={() => setSelectedBadgeGroup(group)}
                                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${isSelected
                                            ? isDirect
                                                ? 'bg-emerald-600 text-white border-emerald-500 shadow-md scale-105'
                                                : 'bg-sky-600 text-white border-sky-500 shadow-md scale-105'
                                            : isDirect
                                                ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60 hover:bg-emerald-900/40'
                                                : 'bg-zinc-800/80 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                                            }`}
                                    >
                                        {isDirect && <CheckCircle2 size={11} />}
                                        {group} {isDirect ? '(Direct)' : '(Compatible)'}
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() => setSelectedBadgeGroup('ALL')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${selectedBadgeGroup === 'ALL'
                                    ? 'bg-red-600 text-white border-red-500 shadow-md'
                                    : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                                    }`}
                            >
                                Show All
                            </button>
                        </div>
                    </div>
                )}
            </form>

            {selectedTab === 'donors' ? (
                <>
                    {loadingDonors ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {[1, 2, 3, 4, 5, 6].map((idx) => (
                                <div key={idx} className="bg-[#18181c] border border-zinc-800/80 rounded-2xl p-4 animate-pulse">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-10 h-10 bg-zinc-800 rounded-xl"></div>
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 bg-zinc-800 rounded w-2/3"></div>
                                            <div className="h-3 bg-zinc-800/60 rounded w-1/3"></div>
                                        </div>
                                    </div>
                                    <div className="h-9 bg-zinc-800/70 rounded-xl mt-4"></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {displayedDonors.map((donor) => (
                                <div
                                    key={donor._id}
                                    className="bg-[#18181c] border border-zinc-800/90 rounded-2xl p-4 flex flex-col justify-between hover:border-zinc-700/80 transition"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-3 mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-red-950/80 text-red-500 border border-red-900/60 rounded-xl flex items-center justify-center font-black text-sm shrink-0">
                                                    {donor.bloodGroup}
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-bold text-white">{donor.name}</h3>
                                                    <div className="flex items-center gap-1 text-[11px] text-zinc-400 mt-0.5">
                                                        <MapPin size={12} className="text-zinc-500" />
                                                        <span>{donor.location}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                {donor.isAvailable !== false ? (
                                                    <span className="inline-flex items-center gap-1 bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 text-[10px] font-medium px-2 py-0.5 rounded-full">
                                                        <ShieldCheck size={11} /> Eligible
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 bg-zinc-800/90 text-zinc-400 border border-zinc-700/50 text-[10px] font-medium px-2 py-0.5 rounded-full">
                                                        <Clock size={11} /> In Cooldown
                                                    </span>
                                                )}

                                                {donor.isDirectMatch && (
                                                    <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide">
                                                        <CheckCircle2 size={11} className="text-emerald-400" /> Direct Match
                                                    </span>
                                                )}
                                                {donor.isCompatibleMatch && (
                                                    <span className="inline-flex items-center gap-1 bg-sky-500/15 text-sky-300 border border-sky-500/40 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide">
                                                        <Sparkles size={11} className="text-sky-400" /> Compatible Match
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="w-full mt-3">
                                            <CallDonorButton
                                                phone={donor.phone}
                                                phoneNumber={donor.phone}
                                                donorName={donor.name}
                                                donor={donor}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {!loadingDonors && displayedDonors.length === 0 && (
                        <div className="border border-zinc-800 bg-[#16161a] rounded-2xl p-12 text-center max-w-md mx-auto my-6">
                            <div className="w-12 h-12 bg-zinc-800/80 text-zinc-400 rounded-full flex items-center justify-center mx-auto mb-3">
                                <UserX size={22} />
                            </div>
                            <h3 className="text-sm font-bold text-white mb-1">No Donors Found</h3>
                            <p className="text-xs text-zinc-400 mb-4">
                                {selectedBadgeGroup && selectedBadgeGroup !== 'ALL'
                                    ? `No available donors found with blood group ${selectedBadgeGroup}.`
                                    : 'No registered donors match your current filter selection.'}
                            </p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="text-xs font-semibold text-red-400 hover:text-red-300 transition"
                                >
                                    Clear all filters
                                </button>
                            )}
                        </div>
                    )}
                </>
            ) : (
                <>
                    {loadingRequests ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {[1, 2, 3].map((idx) => (
                                <div key={idx} className="bg-[#18181c] border border-red-500/20 rounded-2xl p-4 animate-pulse">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-10 h-10 bg-red-950/40 rounded-xl"></div>
                                        <div className="flex-1 space-y-2">
                                            <div className="h-4 bg-zinc-800 rounded w-1/2"></div>
                                            <div className="h-3 bg-zinc-800/60 rounded w-1/4"></div>
                                        </div>
                                    </div>
                                    <div className="h-20 bg-zinc-800/40 rounded-xl mb-3"></div>
                                    <div className="h-9 bg-zinc-800/60 rounded-xl"></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredRequests.map((req) => {
                                const acceptedList = Array.isArray(req.acceptedBy) ? req.acceptedBy : [];
                                const declinedList = Array.isArray(req.declinedBy) ? req.declinedBy : [];
                                const isRequester = Boolean(
                                    req.createdBy && currentUserId && String(req.createdBy) === String(currentUserId)
                                );
                                const isRequestClosed = ['Completed', 'Cancelled', 'Expired'].includes(req.status);

                                const hasUserAccepted = acceptedList.some(
                                    (entry) => entry.donorId && entry.donorId.toString() === String(currentUserId)
                                );
                                const hasUserDeclined = declinedList.some(
                                    (id) => id && id.toString() === String(currentUserId)
                                );

                                const isCompatibleWithRequest =
                                    !currentUser.bloodGroup ||
                                    (COMPATIBILITY_MAP[req.bloodGroup] || [req.bloodGroup]).includes(currentUser.bloodGroup);

                                const isAcceptDisabled =
                                    isRequestClosed ||
                                    hasUserAccepted ||
                                    isCurrentUserInCooldown ||
                                    (hasAnyActiveCommitment && !hasUserAccepted) ||
                                    !isCompatibleWithRequest ||
                                    respondingId === req._id;

                                const acceptTooltip = isRequestClosed
                                    ? `Request is ${req.status}`
                                    : isCurrentUserInCooldown
                                        ? '90-Day Cooldown Active'
                                        : !isCompatibleWithRequest
                                            ? `Incompatible blood group (${currentUser.bloodGroup} cannot donate to ${req.bloodGroup})`
                                            : hasAnyActiveCommitment && !hasUserAccepted
                                                ? 'You already have an active accepted request'
                                                : 'Accept Request';

                                const isDeclineDisabled =
                                    isRequestClosed ||
                                    hasUserDeclined ||
                                    (!hasUserAccepted && (hasAnyActiveCommitment || !isCompatibleWithRequest)) ||
                                    respondingId === req._id;

                                return (
                                    <div
                                        key={req._id || Math.random()}
                                        className="bg-[#18181c] border border-red-500/40 rounded-2xl p-4 flex flex-col justify-between hover:border-red-500/70 transition shadow-lg shadow-red-950/20"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-3">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-10 h-10 bg-red-950 text-red-500 border border-red-800 rounded-xl flex items-center justify-center font-black text-sm shrink-0">
                                                        {req.bloodGroup}
                                                    </div>
                                                    <div>
                                                        <h3 className="text-sm font-bold text-white whitespace-nowrap">
                                                            Patient: {req.patientName}
                                                        </h3>
                                                        <span className="text-[11px] text-red-400 font-medium">
                                                            Units Needed: {req.unitsNeeded}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col items-end gap-1 shrink-0">
                                                    {req.status === 'Completed' ? (
                                                        <span className="inline-flex items-center gap-1 bg-emerald-950/90 text-emerald-400 border border-emerald-700/60 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                            <CheckCircle2 size={10} /> Completed
                                                        </span>
                                                    ) : req.status === 'Cancelled' ? (
                                                        <span className="inline-flex items-center gap-1 bg-zinc-800 text-zinc-400 border border-zinc-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                            Cancelled
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 bg-red-950/80 text-red-400 border border-red-800/60 text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap">
                                                            <AlertTriangle size={9} /> {req.priorityLevel === 'Emergency (Immediate)' ? 'Emergency' : (req.priorityLevel || 'Urgent')}
                                                        </span>
                                                    )}

                                                    {acceptedList.length > 0 && (
                                                        <span className="inline-flex items-center gap-1 bg-emerald-950/90 text-emerald-400 border border-emerald-700/60 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                            <CheckCircle2 size={10} /> Accepted by {acceptedList.map((a) => a.donorName).join(', ')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="text-xs text-zinc-300 space-y-1.5 my-3 bg-[#111115] p-3 rounded-xl border border-zinc-800/80">
                                                <div className="flex items-center gap-2">
                                                    <Building2 size={13} className="text-zinc-400 shrink-0" />
                                                    <span className="truncate">{req.hospitalName}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <MapPin size={13} className="text-zinc-400 shrink-0" />
                                                    <span>{req.location}</span>
                                                </div>
                                                {req.additionalNotes && (
                                                    <p className="text-[11px] text-zinc-400 italic pt-1 border-t border-zinc-800">
                                                        "{req.additionalNotes}"
                                                    </p>
                                                )}
                                            </div>

                                            {/* Recipient Confirmation Controls (for Request Creator) vs Donor Accept / Decline */}
                                            {isRequester ? (
                                                <div className="grid grid-cols-2 gap-2 my-2">
                                                    <button
                                                        type="button"
                                                        disabled={isRequestClosed || respondingId === req._id}
                                                        onClick={() => handleRecipientStatusUpdate(req._id, 'Completed')}
                                                        className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${req.status === 'Completed'
                                                            ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300 cursor-default'
                                                            : isRequestClosed || respondingId === req._id
                                                                ? 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                                                                : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-500 text-white cursor-pointer'
                                                            }`}
                                                    >
                                                        <CheckCircle2 size={13} />
                                                        {req.status === 'Completed' ? 'Completed' : 'Mark Completed'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={isRequestClosed || respondingId === req._id}
                                                        onClick={() => handleRecipientStatusUpdate(req._id, 'Cancelled')}
                                                        className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${req.status === 'Cancelled'
                                                            ? 'bg-zinc-800/90 border-zinc-700 text-zinc-400 cursor-default'
                                                            : isRequestClosed || respondingId === req._id
                                                                ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                                                                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/80 text-zinc-300 cursor-pointer'
                                                            }`}
                                                    >
                                                        <X size={13} />
                                                        {req.status === 'Cancelled' ? 'Cancelled' : 'Cancel Request'}
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-2 gap-2 my-2">
                                                    <button
                                                        type="button"
                                                        disabled={isAcceptDisabled}
                                                        onClick={() => handleRespondRequest(req._id, 'accept')}
                                                        title={acceptTooltip}
                                                        className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${hasUserAccepted
                                                            ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300 cursor-default'
                                                            : isAcceptDisabled
                                                                ? 'bg-zinc-900 border-zinc-800 text-zinc-500 cursor-not-allowed'
                                                                : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-500 text-white cursor-pointer'
                                                            }`}
                                                    >
                                                        <Check size={13} />
                                                        {hasUserAccepted
                                                            ? 'Accepted'
                                                            : !isCompatibleWithRequest
                                                                ? 'Incompatible'
                                                                : hasAnyActiveCommitment
                                                                    ? 'Committed'
                                                                    : 'Accept'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={isDeclineDisabled}
                                                        onClick={() => handleRespondRequest(req._id, 'decline')}
                                                        className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${hasUserDeclined
                                                            ? 'bg-zinc-800/90 border-zinc-700 text-zinc-400 cursor-default'
                                                            : isDeclineDisabled
                                                                ? 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                                                                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/80 text-zinc-300 cursor-pointer'
                                                            }`}
                                                    >
                                                        <X size={13} />
                                                        {hasUserDeclined ? 'Declined' : hasUserAccepted ? 'Cancel' : 'Decline'}
                                                    </button>
                                                </div>
                                            )}

                                            <div className="w-full mt-2">
                                                <CallDonorButton
                                                    phoneNumber={req.contactPhone}
                                                    phone={req.contactPhone}
                                                    donorName={`Contact for ${req.patientName}`}
                                                />
                                            </div>
                                        </div>

                                        <HospitalTransportActions
                                            hospitalName={req.hospitalName}
                                            location={req.location}
                                            lat={req.lat}
                                            lng={req.lng}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {!loadingRequests && filteredRequests.length === 0 && (
                        <div className="border border-zinc-800 bg-[#16161a] rounded-2xl p-12 text-center max-w-md mx-auto my-6">
                            <div className="w-12 h-12 bg-red-950/40 text-red-400 border border-red-900/40 rounded-full flex items-center justify-center mx-auto mb-3">
                                <FileQuestion size={22} />
                            </div>
                            <h3 className="text-sm font-bold text-white mb-1">No Emergency Requests</h3>
                            <p className="text-xs text-zinc-400 mb-4">
                                There are no active emergency requests matching your criteria.
                            </p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="text-xs font-semibold text-red-400 hover:text-red-300 transition"
                                >
                                    Clear all filters
                                </button>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default FindDonors;