import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard, Car, ClipboardList, Users, Shield,
  Plus, Edit2, Trash2, X, Check, Search, RefreshCw,
  CalendarDays, Clock, MapPin, TrendingUp, Activity,
  CheckCircle2, XCircle, AlertTriangle, Zap, ChevronUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';

// ────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const map = {
    active:      'badge-green',
    completed:   'badge-blue',
    cancelled:   'badge-red',
    available:   'badge-green',
    occupied:    'badge-red',
    maintenance: 'badge-yellow',
  };
  return <span className={map[status] || 'badge-blue capitalize'}>{status}</span>;
};

const StatCard = ({ label, value, sub, Icon, from, to, loading }) => (
  <div className={`card p-5 border-l-4 border-${from.split('-')[1]}-500`}>
    <div className="flex items-start justify-between">
      <div>
        {loading
          ? <div className="h-8 w-14 bg-slate-700 rounded animate-pulse mb-1" />
          : <p className="text-3xl font-extrabold text-white">{value ?? '–'}</p>
        }
        <p className="text-slate-400 text-sm mt-0.5">{label}</p>
        {sub && <p className="text-slate-500 text-xs mt-0.5">{sub}</p>}
      </div>
      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${from} ${to} flex items-center justify-center shadow-lg shrink-0`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
    </div>
  </div>
);

// ── Slot modal ────────────────────────────────────────────────────────────────
const SLOT_DEFAULTS = { slot_number: '', floor: 'Ground', slot_type: 'standard', status: 'available' };

const SlotModal = ({ editing, onClose, onSave }) => {
  const [form,    setForm]    = useState(editing || SLOT_DEFAULTS);
  const [saving,  setSaving]  = useState(false);

  useEffect(() => { setForm(editing || SLOT_DEFAULTS); }, [editing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.slot_number.trim()) { toast.error('Slot number is required'); return; }
    setSaving(true);
    try {
      if (editing?.id) {
        await API.put(`/slots/${editing.id}`, form);
        toast.success('Slot updated');
      } else {
        await API.post('/slots', form);
        toast.success('Slot created');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="card w-full max-w-md p-6 animate-bounce-in ring-1 ring-slate-700">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold text-white">{editing?.id ? 'Edit Slot' : 'Add New Slot'}</h3>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Slot Number</label>
            <input
              type="text"
              value={form.slot_number}
              onChange={(e) => setForm((p) => ({ ...p, slot_number: e.target.value.toUpperCase() }))}
              placeholder="e.g. A-01"
              className="input-field font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Floor</label>
              <select
                value={form.floor}
                onChange={(e) => setForm((p) => ({ ...p, floor: e.target.value }))}
                className="input-field"
              >
                {['Ground', 'First', 'Second', 'Third', 'Basement'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Type</label>
              <select
                value={form.slot_type}
                onChange={(e) => setForm((p) => ({ ...p, slot_type: e.target.value }))}
                className="input-field"
              >
                {['standard', 'compact', 'handicap', 'ev'].map((t) => (
                  <option key={t} value={t} className="capitalize">{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="input-field"
            >
              {['available', 'occupied', 'maintenance'].map((s) => (
                <option key={s} value={s} className="capitalize">{s}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-60">
              {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
              {editing?.id ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ────────────────────────────────────────────────────────────────────────────
// AdminDashboard
// ────────────────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'overview',  label: 'Overview',  Icon: LayoutDashboard },
  { id: 'slots',     label: 'Slots',     Icon: Car             },
  { id: 'bookings',  label: 'Bookings',  Icon: ClipboardList   },
  { id: 'users',     label: 'Users',     Icon: Users           },
];

const AdminDashboard = () => {
  const [tab,            setTab]            = useState('overview');
  const [stats,          setStats]          = useState({});
  const [recentBookings, setRecentBookings] = useState([]);
  const [slots,          setSlots]          = useState([]);
  const [allBookings,    setAllBookings]    = useState([]);
  const [users,          setUsers]          = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [search,         setSearch]         = useState('');

  // Slot modal
  const [showModal, setShowModal] = useState(false);
  const [editing,   setEditing]   = useState(null);

  // ── Fetchers ───────────────────────────────────────────────────────────────
  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/bookings/dashboard');
      setStats(data.stats);
      setRecentBookings(data.recentBookings);
    } catch { toast.error('Failed to load overview'); }
    finally  { setLoading(false); }
  }, []);

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/slots');
      setSlots(data.slots);
    } catch { toast.error('Failed to load slots'); }
    finally  { setLoading(false); }
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/bookings');
      setAllBookings(data.bookings);
    } catch { toast.error('Failed to load bookings'); }
    finally  { setLoading(false); }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/users');
      setUsers(data.users);
    } catch { toast.error('Failed to load users'); }
    finally  { setLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === 'overview') fetchOverview();
    if (tab === 'slots')    fetchSlots();
    if (tab === 'bookings') fetchBookings();
    if (tab === 'users')    fetchUsers();
  }, [tab, fetchOverview, fetchSlots, fetchBookings, fetchUsers]);

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleDeleteSlot = async (id) => {
    if (!window.confirm('Delete this slot permanently?')) return;
    try {
      await API.delete(`/slots/${id}`);
      toast.success('Slot deleted');
      fetchSlots();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const handleCancelBooking = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await API.delete(`/bookings/${id}`);
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to cancel'); }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user? This will also delete all their bookings.')) return;
    try {
      await API.delete(`/users/${id}`);
      toast.success('User deleted');
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const openCreate = () => { setEditing(null); setShowModal(true); };
  const openEdit   = (s)  => { setEditing(s);   setShowModal(true); };
  const onSaved    = ()   => { setShowModal(false); fetchSlots(); if (tab === 'overview') fetchOverview(); };

  // ── Derived ────────────────────────────────────────────────────────────────
  const filteredSlots = slots.filter((s) =>
    s.slot_number.toLowerCase().includes(search.toLowerCase()) ||
    s.floor.toLowerCase().includes(search.toLowerCase())
  );
  const filteredBookings = allBookings.filter((b) =>
    b.slot_number?.toLowerCase().includes(search.toLowerCase()) ||
    b.vehicle_number?.toLowerCase().includes(search.toLowerCase()) ||
    b.user_name?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  // ── Render helpers ─────────────────────────────────────────────────────────
  const Spinner = () => (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
    </div>
  );

  const SectionHeader = ({ title, subtitle, action }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h2 className="text-lg font-bold text-white">{title}</h2>
        {subtitle && <p className="text-slate-500 text-xs mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-8 py-1.5 text-sm w-44"
          />
        </div>
        {action}
      </div>
    </div>
  );

  // ── Overview ───────────────────────────────────────────────────────────────
  const renderOverview = () => (
    <div className="space-y-8 animate-fade-in">
      {/* Stats grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Bookings"  value={stats.totalBookings}  Icon={ClipboardList}  from="from-blue-500"    to="to-blue-700"    loading={loading} />
        <StatCard label="Active Bookings" value={stats.activeBookings}  Icon={CheckCircle2}   from="from-emerald-500" to="to-green-700"   loading={loading} />
        <StatCard label="Total Users"     value={stats.totalUsers}      Icon={Users}          from="from-violet-500"  to="to-purple-700"  loading={loading} />
        <StatCard label="Total Slots"     value={stats.totalSlots}      Icon={Car}            from="from-cyan-500"    to="to-teal-700"    loading={loading} />
      </div>

      {/* Slot occupancy mini chart */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Available',   value: stats.availableSlots, total: stats.totalSlots, color: 'bg-emerald-500' },
          { label: 'Occupied',    value: stats.occupiedSlots,  total: stats.totalSlots, color: 'bg-red-500'     },
          { label: 'Cancelled',   value: stats.cancelledBookings, total: stats.totalBookings, color: 'bg-yellow-500' },
        ].map(({ label, value, total, color }) => {
          const pct = total > 0 ? Math.round((value / total) * 100) : 0;
          return (
            <div key={label} className="card p-4">
              <div className="flex justify-between items-baseline mb-2">
                <span className="text-slate-400 text-sm">{label}</span>
                <span className="text-white font-bold">{loading ? '–' : value ?? 0}</span>
              </div>
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                {!loading && <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />}
              </div>
              <p className="text-slate-500 text-xs mt-1">{loading ? '–' : `${pct}%`}</p>
            </div>
          );
        })}
      </div>

      {/* Recent bookings */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white">Recent Bookings</h3>
            <p className="text-slate-500 text-xs mt-0.5">Last 5 parking reservations</p>
          </div>
          <button onClick={fetchOverview} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        {loading ? <Spinner /> : recentBookings.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">No bookings yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Slot</th>
                  <th className="table-th">Vehicle</th>
                  <th className="table-th">Date</th>
                  <th className="table-th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="table-td">
                      <p className="text-white font-medium text-sm">{b.user_name}</p>
                      <p className="text-slate-500 text-xs">{b.user_email}</p>
                    </td>
                    <td className="table-td text-white font-semibold">{b.slot_number}</td>
                    <td className="table-td font-mono text-slate-300">{b.vehicle_number}</td>
                    <td className="table-td text-slate-300">
                      {new Date(b.booking_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="table-td"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // ── Slots tab ──────────────────────────────────────────────────────────────
  const renderSlots = () => (
    <div className="animate-fade-in">
      <SectionHeader
        title="Parking Slots"
        subtitle={`${slots.length} total slots`}
        action={
          <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm py-1.5 px-4">
            <Plus className="w-4 h-4" /> Add Slot
          </button>
        }
      />
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : filteredSlots.length === 0 ? (
          <div className="text-center py-16">
            <Car className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No slots found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr>
                  <th className="table-th">#</th>
                  <th className="table-th">Slot No.</th>
                  <th className="table-th">Floor</th>
                  <th className="table-th">Type</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredSlots.map((s, i) => (
                  <tr key={s.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="table-td text-slate-500">{i + 1}</td>
                    <td className="table-td">
                      <span className="font-bold text-white font-mono">{s.slot_number}</span>
                    </td>
                    <td className="table-td text-slate-300">{s.floor}</td>
                    <td className="table-td capitalize text-slate-300">{s.slot_type}</td>
                    <td className="table-td"><StatusBadge status={s.status} /></td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEdit(s)}
                          className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-all"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSlot(s.id)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
  );

  // ── Bookings tab ───────────────────────────────────────────────────────────
  const renderBookings = () => (
    <div className="animate-fade-in">
      <SectionHeader
        title="All Bookings"
        subtitle={`${allBookings.length} total reservations`}
        action={null}
      />
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : filteredBookings.length === 0 ? (
          <div className="text-center py-16">
            <ClipboardList className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No bookings found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="table-th">#</th>
                  <th className="table-th">User</th>
                  <th className="table-th">Slot</th>
                  <th className="table-th">Vehicle</th>
                  <th className="table-th">Date / Time</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredBookings.map((b, i) => (
                  <tr key={b.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="table-td text-slate-500">{i + 1}</td>
                    <td className="table-td">
                      <p className="text-white font-medium text-sm">{b.user_name}</p>
                      <p className="text-slate-500 text-xs">{b.user_email}</p>
                    </td>
                    <td className="table-td">
                      <span className="font-semibold text-white">{b.slot_number}</span>
                      <span className="text-slate-500 text-xs block">{b.floor}</span>
                    </td>
                    <td className="table-td font-mono text-slate-300 tracking-wide">{b.vehicle_number}</td>
                    <td className="table-td">
                      <p className="text-slate-300 text-sm">
                        {new Date(b.booking_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                      <p className="text-slate-500 text-xs">{b.booking_time}</p>
                    </td>
                    <td className="table-td"><StatusBadge status={b.status} /></td>
                    <td className="table-td">
                      {b.status === 'active' && (
                        <button
                          onClick={() => handleCancelBooking(b.id)}
                          className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg text-xs font-medium transition-all"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // ── Users tab ──────────────────────────────────────────────────────────────
  const renderUsers = () => (
    <div className="animate-fade-in">
      <SectionHeader
        title="Registered Users"
        subtitle={`${users.filter((u) => u.role === 'user').length} members`}
        action={null}
      />
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : filteredUsers.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead>
                <tr>
                  <th className="table-th">#</th>
                  <th className="table-th">Name</th>
                  <th className="table-th">Email</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Joined</th>
                  <th className="table-th">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredUsers.map((u, i) => (
                  <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="table-td text-slate-500">{i + 1}</td>
                    <td className="table-td">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {u.name[0].toUpperCase()}
                        </div>
                        <span className="text-white font-medium text-sm">{u.name}</span>
                      </div>
                    </td>
                    <td className="table-td text-slate-300 text-sm">{u.email}</td>
                    <td className="table-td">
                      <span className={u.role === 'admin' ? 'badge-purple' : 'badge-blue'}>
                        {u.role}
                      </span>
                    </td>
                    <td className="table-td text-slate-400 text-sm">
                      {new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="table-td">
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                          title="Delete user"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-950 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Page header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-700 rounded-xl flex items-center justify-center shadow-lg">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Admin Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">Manage your entire parking system</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-slate-900 border border-slate-800 rounded-2xl mb-8 overflow-x-auto">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => { setTab(id); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 flex-1 justify-center ${
                tab === id
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'overview' && renderOverview()}
        {tab === 'slots'    && renderSlots()}
        {tab === 'bookings' && renderBookings()}
        {tab === 'users'    && renderUsers()}
      </div>

      {/* Slot modal */}
      {showModal && (
        <SlotModal
          editing={editing}
          onClose={() => setShowModal(false)}
          onSave={onSaved}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
