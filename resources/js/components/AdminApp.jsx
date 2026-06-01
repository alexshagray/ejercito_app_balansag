import React, { useState, useEffect } from 'react';

export default function AdminApp() {
    const [token, setToken] = useState(localStorage.getItem('admin_token') || null);
    const [adminUser, setAdminUser] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [actionLoadingId, setActionLoadingId] = useState(null);

    // Global Notifications
    const [notifications, setNotifications] = useState([]);
    const [showNotificationModal, setShowNotificationModal] = useState(false);
    const [currentNotification, setCurrentNotification] = useState(null);
    const [showNotificationsMenu, setShowNotificationsMenu] = useState(false);

    // Poll for notifications
    useEffect(() => {
        const pollNotifications = async () => {
            try {
                const res = await fetch('/api/notifications');
                const data = await res.json();
                setNotifications(data);

                const readIds = JSON.parse(localStorage.getItem('readNotifications') || '[]');
                const unreadAlerts = data.filter(n => n.type === 'event_alert' && !readIds.includes(n.id));
                
                if (unreadAlerts.length > 0) {
                    setCurrentNotification(unreadAlerts[0]);
                    setShowNotificationModal(true);
                }
            } catch (err) {
                console.error('Failed to poll notifications', err);
            }
        };
        
        pollNotifications();
        const interval = setInterval(pollNotifications, 10000);
        return () => clearInterval(interval);
    }, []);

    const dismissNotification = () => {
        if (currentNotification) {
            const readIds = JSON.parse(localStorage.getItem('readNotifications') || '[]');
            if (!readIds.includes(currentNotification.id)) {
                readIds.push(currentNotification.id);
                localStorage.setItem('readNotifications', JSON.stringify(readIds));
            }
        }
        setShowNotificationModal(false);
        setCurrentNotification(null);
    };

    // Login Form State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loginLoading, setLoginLoading] = useState(false);
    const [loginError, setLoginError] = useState(null);

    // Dashboard Search & Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [filterTab, setFilterTab] = useState('all'); // 'all', 'pending', 'approved'

    // On Load: fetch profile & users if token exists
    useEffect(() => {
        if (token) {
            fetchUsers();
            fetchAdminProfile();
        }
    }, [token]);

    const fetchAdminProfile = async () => {
        try {
            const res = await fetch('/api/user', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            if (res.ok) {
                const data = await res.json();
                setAdminUser(data);
            }
        } catch (e) {
            console.error('Failed to load profile', e);
        }
    };

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/admin/users', {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!res.ok) {
                if (res.status === 401 || res.status === 403) {
                    handleLogout();
                    throw new Error('Session expired or unauthorized.');
                }
                throw new Error('Failed to retrieve user accounts.');
            }
            const data = await res.json();
            setUsers(data);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoginLoading(true);
        setLoginError(null);

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || 'Login failed. Please check credentials.');
            }

            if (data.user.role !== 'admin') {
                throw new Error('Access denied. Admin privileges required.');
            }

            localStorage.setItem('admin_token', data.access_token);
            setToken(data.access_token);
            setAdminUser(data.user);
        } catch (e) {
            setLoginError(e.message);
        } finally {
            setLoginLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('admin_token');
        setToken(null);
        setAdminUser(null);
        setUsers([]);
    };

    const handleApprove = async (id) => {
        setActionLoadingId(id);
        try {
            const res = await fetch(`/api/admin/users/${id}/approve`, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!res.ok) {
                throw new Error('Approval failed.');
            }
            // Update local users array
            setUsers(prev => prev.map(u => u.id === id ? { ...u, approved: true } : u));
        } catch (e) {
            alert(e.message);
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleReject = async (id) => {
        if (!confirm('Are you sure you want to reject and delete this registration request?')) return;
        setActionLoadingId(id);
        try {
            const res = await fetch(`/api/admin/users/${id}`, {
                method: 'DELETE',
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            if (!res.ok) {
                throw new Error('Rejection failed.');
            }
            // Remove user from local list
            setUsers(prev => prev.filter(u => u.id !== id));
        } catch (e) {
            alert(e.message);
        } finally {
            setActionLoadingId(null);
        }
    };

    // Derived State Filters
    const pendingUsers = users.filter(u => !u.approved && u.role !== 'admin');
    const approvedResponders = users.filter(u => u.approved && u.role !== 'admin');

    const filteredUsers = users.filter(user => {
        // Exclude the current admin from normal management lists
        if (user.role === 'admin') return false;

        const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              user.email.toLowerCase().includes(searchTerm.toLowerCase());

        if (filterTab === 'pending') {
            return matchesSearch && !user.approved;
        }
        if (filterTab === 'approved') {
            return matchesSearch && user.approved;
        }
        return matchesSearch;
    });

    // Render Login Interface if no token
    if (!token) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[#08080a] px-4 font-sans">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(10,132,255,0.08),transparent_50%)] pointer-events-none" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.05),transparent_40%)] pointer-events-none" />
                
                <div className="w-full max-w-md bg-[#111115] border border-[#23232a] rounded-3xl p-8 shadow-2xl relative z-10">
                    <div className="flex justify-center mb-6">
                        <div className="bg-[rgba(10,132,255,0.1)] p-4 rounded-2xl border border-[rgba(10,132,255,0.2)]">
                            <svg className="w-8 h-8 text-[#0a84ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                        </div>
                    </div>

                    <h2 className="text-2xl font-extrabold text-center text-white tracking-tight mb-1">EMERGENCY RESPONDER</h2>
                    <p className="text-sm text-gray-400 text-center mb-8">Admin Control Center</p>

                    {loginError && (
                        <div className="mb-6 bg-red-950/40 border border-red-500/50 rounded-xl p-4 text-sm text-red-400 text-center animate-pulse">
                            {loginError}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Email Address</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-[#181820] border border-[#2b2b35] rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-[#0a84ff] transition-all"
                                placeholder="admin@balansag.com"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">Password</label>
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-[#181820] border border-[#2b2b35] rounded-xl px-4 py-3.5 text-sm text-white focus:outline-none focus:border-[#0a84ff] transition-all"
                                placeholder="••••••••"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loginLoading}
                            className="w-full bg-[#0a84ff] hover:bg-[#0070df] text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-lg hover:shadow-[#0a84ff]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                        >
                            {loginLoading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                'Access Dashboard'
                            )}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#08080a] text-gray-100 font-sans pb-12">
            {/* Header banner glow */}
            <div className="absolute top-0 left-0 right-0 h-96 bg-[radial-gradient(circle_at_top,rgba(10,132,255,0.08),transparent_70%)] pointer-events-none" />

            {/* Navbar */}
            <nav className="border-b border-[#1f1f26] bg-[#0c0c10]/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-20">
                        <div className="flex items-center gap-3">
                            <div className="bg-[rgba(10,132,255,0.1)] p-2.5 rounded-xl border border-[rgba(10,132,255,0.2)]">
                                <svg className="w-6 h-6 text-[#0a84ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                            </div>
                            <div>
                                <span className="text-lg font-black text-white tracking-wider">BALANSAG</span>
                                <span className="text-xs block text-gray-400 font-medium">Emergency Control Dashboard</span>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                            <div className="hidden md:block text-right mr-4">
                                <div className="text-sm font-semibold text-white">{adminUser?.name || 'Admin'}</div>
                                <div className="text-xs text-gray-400">System Administrator</div>
                            </div>
                            <div className="relative mr-4" style={{display: 'flex', alignItems: 'center'}}>
                                <button 
                                    onClick={() => setShowNotificationsMenu(!showNotificationsMenu)}
                                    className="bg-[#181822] hover:bg-[#20202b] border border-[#2b2b35] text-gray-300 p-2 rounded-xl transition-all cursor-pointer relative"
                                >
                                    🔔
                                    {notifications.length > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{notifications.length}</span>}
                                </button>
                                {showNotificationsMenu && (
                                    <div className="absolute top-12 right-0 w-80 bg-[#111116] border border-[#202028] rounded-xl shadow-2xl z-50 overflow-hidden">
                                        <div className="p-3 border-b border-[#202028] bg-[#0d0d12] font-bold text-white text-sm flex justify-between items-center">
                                            <span>Notifications</span>
                                            <span className="text-xs bg-[#202028] px-2 py-0.5 rounded-full text-gray-400">{notifications.length} Total</span>
                                        </div>
                                        <div className="max-h-80 overflow-y-auto">
                                            {notifications.length === 0 ? (
                                                <div className="p-6 text-center text-gray-500 text-xs">No notifications yet</div>
                                            ) : (
                                                notifications.map(n => {
                                                    const isUnread = !(JSON.parse(localStorage.getItem('readNotifications') || '[]').includes(n.id));
                                                    return (
                                                        <div key={n.id} className={`p-4 border-b border-[#202028] last:border-0 ${isUnread ? 'bg-[rgba(10,132,255,0.05)]' : 'hover:bg-[#181822]'}`}>
                                                            <div className="flex justify-between items-start mb-1">
                                                                <span className="font-semibold text-white text-sm">{n.title}</span>
                                                                {isUnread && <span className="w-2 h-2 bg-red-500 rounded-full mt-1"></span>}
                                                            </div>
                                                            <p className="text-xs text-gray-400 mt-1 line-clamp-2">{n.message}</p>
                                                            <div className="text-[10px] text-gray-500 mt-2">{new Date(n.created_at).toLocaleString()}</div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={handleLogout}
                                className="bg-[#181822] hover:bg-red-950/30 border border-[#2b2b35] hover:border-red-800/50 text-gray-300 hover:text-red-400 text-sm px-4 py-2 rounded-xl transition-all cursor-pointer"
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 relative z-10">
                {/* Stats Counters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
                    <div className="bg-[#111116] border border-[#202028] p-6 rounded-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,rgba(10,132,255,0.05),transparent_70%)]" />
                        <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Total Registrations</div>
                        <div className="text-3xl font-black text-white">{users.filter(u => u.role !== 'admin').length}</div>
                        <div className="text-xs text-gray-500 mt-2">All submitted accounts</div>
                    </div>

                    <div className="bg-[#111116] border border-[#202028] p-6 rounded-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.05),transparent_70%)]" />
                        <div className="text-xs font-semibold text-[#f59e0b] uppercase tracking-widest mb-2">Pending Approvals</div>
                        <div className="text-3xl font-black text-[#f59e0b]">{pendingUsers.length}</div>
                        <div className="text-xs text-amber-500/70 mt-2">Action required by admin</div>
                    </div>

                    <div className="bg-[#111116] border border-[#202028] p-6 rounded-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.05),transparent_70%)]" />
                        <div className="text-xs font-semibold text-[#10b981] uppercase tracking-widest mb-2">Approved Responders</div>
                        <div className="text-3xl font-black text-[#10b981]">{approvedResponders.length}</div>
                        <div className="text-xs text-emerald-500/70 mt-2">Active mobile clients</div>
                    </div>
                </div>

                {/* Dashboard Operations Section */}
                <div className="bg-[#111116] border border-[#202028] rounded-3xl overflow-hidden shadow-xl">
                    <div className="p-6 border-b border-[#202028] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0d0d12]">
                        <div>
                            <h3 className="text-xl font-bold text-white">Manage User Accounts</h3>
                            <p className="text-xs text-gray-400 mt-1">Review, approve, or reject first responder registrations</p>
                        </div>

                        {/* Search and Filters */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            {/* Search */}
                            <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </span>
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search name or email..."
                                    className="w-full sm:w-64 bg-[#181822] border border-[#2b2b35] pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:border-[#0a84ff] transition-all text-white placeholder-gray-500"
                                />
                            </div>

                            {/* Refresh Button */}
                            <button
                                onClick={fetchUsers}
                                className="bg-[#181822] hover:bg-[#20202b] border border-[#2b2b35] p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center"
                                title="Refresh list"
                            >
                                <svg className={`w-4 h-4 text-gray-300 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 12H18" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex border-b border-[#202028] bg-[#0c0c10] px-6 py-2 gap-2">
                        <button
                            onClick={() => setFilterTab('all')}
                            className={`px-4 py-2 text-xs font-bold tracking-wider uppercase rounded-lg transition-all cursor-pointer ${filterTab === 'all' ? 'bg-[#1c1c24] text-white border border-[#2c2c36]' : 'text-gray-400 hover:text-white'}`}
                        >
                            All ({users.filter(u => u.role !== 'admin').length})
                        </button>
                        <button
                            onClick={() => setFilterTab('pending')}
                            className={`px-4 py-2 text-xs font-bold tracking-wider uppercase rounded-lg transition-all cursor-pointer ${filterTab === 'pending' ? 'bg-amber-950/40 text-amber-400 border border-amber-800/40' : 'text-gray-400 hover:text-white'}`}
                        >
                            Pending Approvals ({pendingUsers.length})
                        </button>
                        <button
                            onClick={() => setFilterTab('approved')}
                            className={`px-4 py-2 text-xs font-bold tracking-wider uppercase rounded-lg transition-all cursor-pointer ${filterTab === 'approved' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/40' : 'text-gray-400 hover:text-white'}`}
                        >
                            Approved ({approvedResponders.length})
                        </button>
                    </div>

                    {/* Users list container */}
                    <div className="p-6">
                        {loading && users.length === 0 ? (
                            <div className="py-20 flex flex-col items-center justify-center gap-3">
                                <div className="w-8 h-8 border-3 border-gray-600 border-t-[#0a84ff] rounded-full animate-spin" />
                                <span className="text-sm text-gray-400 font-medium">Fetching accounts...</span>
                            </div>
                        ) : error ? (
                            <div className="py-12 text-center">
                                <p className="text-red-400 font-semibold mb-4">{error}</p>
                                <button
                                    onClick={fetchUsers}
                                    className="bg-[#0a84ff] hover:bg-[#0070df] text-white font-semibold px-6 py-2 rounded-xl transition-all cursor-pointer"
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : filteredUsers.length === 0 ? (
                            <div className="py-16 text-center text-gray-500">
                                <svg className="w-12 h-12 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                <p className="text-sm font-semibold">No registrations found</p>
                                <p className="text-xs text-gray-600 mt-1">Try adjusting your filters or search terms</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-[#202028] text-xs font-bold text-gray-400 uppercase tracking-widest">
                                            <th className="pb-4">Name / Role</th>
                                            <th className="pb-4">Email</th>
                                            <th className="pb-4">Registration Date</th>
                                            <th className="pb-4">Status</th>
                                            <th className="pb-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#181822]">
                                        {filteredUsers.map((user) => (
                                            <tr key={user.id} className="text-sm group hover:bg-[#15151b]/40 transition-colors">
                                                <td className="py-4.5 pr-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-[#181822] border border-[#2b2b35] flex items-center justify-center font-bold text-gray-300">
                                                            {user.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <div className="font-semibold text-white group-hover:text-[#0a84ff] transition-colors">{user.name}</div>
                                                            <div className="text-xs text-gray-500 capitalize">{user.role}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4.5 pr-4 text-gray-300 font-mono text-xs">{user.email}</td>
                                                <td className="py-4.5 pr-4 text-gray-400 text-xs">
                                                    {new Date(user.created_at).toLocaleDateString(undefined, {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </td>
                                                <td className="py-4.5 pr-4">
                                                    {user.approved ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/50 text-emerald-400 border border-emerald-800/40">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                            Approved
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/50 text-amber-400 border border-amber-800/40">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                                                            Pending Approval
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4.5 text-right">
                                                    <div className="flex items-center justify-end gap-2.5">
                                                        {!user.approved && (
                                                            <button
                                                                onClick={() => handleApprove(user.id)}
                                                                disabled={actionLoadingId === user.id}
                                                                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all shadow-md hover:shadow-emerald-600/10 cursor-pointer flex items-center gap-1"
                                                            >
                                                                {actionLoadingId === user.id ? (
                                                                    <div className="w-3.5 h-3.5 border border-white/30 border-t-white rounded-full animate-spin" />
                                                                ) : (
                                                                    'Approve'
                                                                )}
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleReject(user.id)}
                                                            disabled={actionLoadingId === user.id}
                                                            className="bg-red-650 hover:bg-red-500/80 disabled:opacity-50 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all border border-red-500/30 cursor-pointer flex items-center gap-1"
                                                        >
                                                            {actionLoadingId === user.id ? (
                                                                <div className="w-3.5 h-3.5 border border-white/30 border-t-white rounded-full animate-spin" />
                                                            ) : (
                                                                user.approved ? 'Delete' : 'Reject'
                                                            )}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Global Notification Modal */}
            {showNotificationModal && currentNotification && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000] p-4">
                    <div className="bg-[#1e212b] border-2 border-red-500 rounded-xl w-full max-w-md shadow-[0_10px_40px_rgba(239,68,68,0.2)] animate-[popIn_0.3s_cubic-bezier(0.175,0.885,0.32,1.275)]">
                        <div className="flex justify-between items-center p-5 border-b border-[#2d3748] bg-red-500/10 rounded-t-lg">
                            <h3 className="m-0 text-red-500 text-lg font-bold">🚨 New System Alert</h3>
                            <button onClick={dismissNotification} className="text-gray-400 hover:text-white transition-colors cursor-pointer text-xl">✖</button>
                        </div>
                        <div className="p-6">
                            <h4 className="m-0 mb-2.5 text-white text-base font-semibold">{currentNotification.title}</h4>
                            <p className="m-0 text-slate-300 text-sm leading-relaxed">{currentNotification.message}</p>
                        </div>
                        <div className="p-5 border-t border-[#2d3748]">
                            <button onClick={dismissNotification} className="w-full bg-[#0a84ff] hover:bg-[#0070df] text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg cursor-pointer">
                                Acknowledge
                            </button>
                        </div>
                    </div>
                    <style>{`
                        @keyframes popIn {
                            0% { transform: scale(0.8); opacity: 0; }
                            100% { transform: scale(1); opacity: 1; }
                        }
                    `}</style>
                </div>
            )}
        </div>
    );
}
