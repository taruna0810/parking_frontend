import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Car, CalendarDays, Clock, MapPin, PlusCircle,
  ClipboardList, CheckCircle2, XCircle, RefreshCw, ArrowRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';

// ── Animated counter ──────────────────────────────────────────────────────────
const useCounter = (target, duration = 1200) => {
  const [count, setCount] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    if (target === 0) { setCount(0); return; }
    const start = Date.now();
    const tick = () => {
      const elapsed  = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(target * eased));
      if (progress < 1) raf.current = requestAnimationFrame(tick);
      else setCount(target);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return count;
};

// ── SVG Ring Progress ─────────────────────────────────────────────────────────
const RingProgress = ({ value, max, color, size = 56, strokeWidth = 4.5 }) => {
  const r    = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const pct  = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeDasharray={`${circ * pct} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(.4,0,.2,1)' }} />
    </svg>
  );
};

// ── Status badge ──────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const cfg = {
    active:    { cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20', dot: 'bg-emerald-400 animate-pulse' },
    completed: { cls: 'text-blue-400 bg-blue-400/10 border-blue-400/20',         dot: 'bg-blue-400' },
    cancelled: { cls: 'text-red-400 bg-red-400/10 border-red-400/20',             dot: 'bg-red-400' },
  };
  const c = cfg[status] || cfg.completed;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${c.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {status}
    </span>
  );
};

// ── Stat card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, total, Icon, gradient, ringColor, loading }) => {
  const animated = useCounter(loading ? 0 : value);
  return (
    <div className="relative overflow-hidden card-hover p-5 group">
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-gradient-to-br ${gradient} opacity-10 blur-xl group-hover:opacity-25 transition-opacity duration-500`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg mb-3`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          {loading ? (
            <div className="h-8 w-14 bg-slate-700 rounded-lg animate-pulse mb-1" />
          ) : (
            <p className="text-3xl font-black text-white tabular-nums">{animated}</p>
          )}
          <p className="text-slate-400 text-xs font-medium mt-0.5 leading-tight">{label}</p>
        </div>
        {!loading && total > 0 && (
          <div className="shrink-0 -mt-1">
            <RingProgress value={value} max={total} color={ringColor} />
          </div>
        )}
      </div>
    </div>
  );
};

// ── Skeleton row ──────────────────────────────────────────────────────────────
const SkeletonRow = () => (
  <tr className="border-b border-slate-800/40">
    {[30, 80, 90, 70, 60, 50, 40].map((w, i) => (
      <td key={i} className="table-td">
        <div className="h-4 bg-slate-800 rounded-lg animate-pulse" style={{ width: `${w}%`, animationDelay: `${i * 80}ms` }} />
      </td>
    ))}
  </tr>
);

// ── Component ─────────────────────────────────────────────────────────────────
const UserDashboard = () => {
  const { user } = useAuth();
  const [bookings,   setBookings]   = useState([]);
  const [available,  setAvailable]  = useState(0);
  const [totalSlots, setTotalSlots] = useState(0);
  const [loading,    setLoading]    = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, sRes] = await Promise.all([
        API.get('/bookings'),
        API.get('/slots'),
      ]);
      setBookings(bRes.data.bookings);
      const slots = sRes.data.slots;
      setAvailable(slots.filter((s) => s.status === 'available').length);
      setTotalSlots(slots.length);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await API.delete(`/bookings/${id}`);
      toast.success('Booking cancelled successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel booking');
    }
  };

  const active    = bookings.filter((b) => b.status === 'active').length;
  const cancelled = bookings.filter((b) => b.status === 'cancelled').length;
  const total     = bookings.length;
  const occupancy = totalSlots > 0 ? Math.round(((totalSlots - available) / totalSlots) * 100) : 0;

  const stats = [
    { label: 'Total Bookings',  value: total,     total: Math.max(total, 10), Icon: ClipboardList, gradient: 'from-blue-500 to-blue-700',     ringColor: '#3b82f6' },
    { label: 'Active Bookings', value: active,    total: Math.max(total, 1),  Icon: CheckCircle2,  gradient: 'from-emerald-500 to-green-700', ringColor: '#10b981' },
    { label: 'Available Slots', value: available, total: totalSlots,          Icon: Car,           gradient: 'from-cyan-500 to-teal-700',     ringColor: '#06b6d4' },
    { label: 'Cancelled',       value: cancelled, total: Math.max(total, 1),  Icon: XCircle,       gradient: 'from-rose-500 to-red-700',      ringColor: '#f43f5e' },
  ];

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-950 pb-16">
      {/* Ambient glow blobs */}
      <div className="fixed pointer-events-none inset-0 overflow-hidden -z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/4 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* ── Welcome Banner ────────────────────────────── */}
        <div className="relative overflow-hidden rounded-2xl border border-blue-500/20 p-6 sm:p-8"
          style={{ background: 'linear-gradient(135deg, rgba(30,58,138,0.45) 0%, rgba(15,23,42,0.92) 50%, rgba(8,51,68,0.35) 100%)' }}>
          {/* Animated orbs */}
          <div className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 bg-blue-600/15 rounded-full blur-3xl animate-pulse" />
          <div className="pointer-events-none absolute -left-8 -bottom-8 w-48 h-48 bg-cyan-600/10 rounded-full blur-3xl" />
          {/* Dot grid overlay */}
          <div className="absolute inset-0 opacity-[0.025]"
            style={{ backgroundImage: 'radial-gradient(rgba(148,163,184,0.8) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 text-xs font-bold tracking-widest uppercase">
                  {available} slots available right now
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                Welcome back, <span className="gradient-text">{user?.name}</span>! 👋
              </h1>
              <p className="text-slate-400 text-sm mt-1.5">
                You have <span className="text-white font-semibold">{active} active</span> parking reservation{active !== 1 ? 's' : ''}.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {/* Occupancy ring */}
              {totalSlots > 0 && (
                <div className="hidden sm:flex flex-col items-center gap-1">
                  <div className="relative">
                    <RingProgress value={totalSlots - available} max={totalSlots} color="#f43f5e" size={64} strokeWidth={5} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs font-black text-white">{occupancy}%</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">Occupied</span>
                </div>
              )}
              <Link to="/book" className="btn-primary inline-flex items-center gap-2 text-sm">
                <PlusCircle className="w-4 h-4" /> Book a Slot <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* ── Stats ─────────────────────────────────────── */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map((s) => (
            <StatCard key={s.label} {...s} loading={loading} />
          ))}
        </div>

        {/* ── Bookings Table ────────────────────────────── */}
        <div className="card overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-800/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
                <ClipboardList className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">My Booking History</h2>
                <p className="text-slate-500 text-xs">All your parking reservations</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!loading && total > 0 && (
                <span className="hidden sm:inline-flex px-2 py-0.5 bg-blue-500/10 text-blue-400 text-xs rounded-lg font-semibold border border-blue-500/20">
                  {total} record{total !== 1 ? 's' : ''}
                </span>
              )}
              <button onClick={fetchData} disabled={loading}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all duration-200 disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr>{['#','Slot','Vehicle','Date','Time','Status','Action'].map(h => <th key={h} className="table-th">{h}</th>)}</tr>
                </thead>
                <tbody>{[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}</tbody>
              </table>
            </div>
          ) : bookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-6">
              <div className="relative mb-5">
                <div className="w-20 h-20 bg-slate-800/80 rounded-3xl flex items-center justify-center border border-slate-700/50">
                  <Car className="w-9 h-9 text-slate-600" />
                </div>
                <div className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/40">
                  <PlusCircle className="w-3.5 h-3.5 text-white" />
                </div>
              </div>
              <h3 className="text-white font-bold text-lg mb-1">No bookings yet</h3>
              <p className="text-slate-500 text-sm mb-6 text-center max-w-xs">Reserve your first parking slot. It only takes 30 seconds!</p>
              <Link to="/book" className="btn-primary text-sm inline-flex items-center gap-2">
                <PlusCircle className="w-4 h-4" /> Book Your First Slot
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr>{['#','Slot','Vehicle','Date','Time','Status','Action'].map(h => <th key={h} className="table-th">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {bookings.map((b, i) => (
                    <tr key={b.id} className={`transition-colors ${b.status === 'active' ? 'hover:bg-emerald-500/5' : 'hover:bg-slate-800/20'}`}>
                      <td className="table-td"><span className="text-slate-500 text-xs tabular-nums">{i + 1}</span></td>

                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${b.status === 'active' ? 'bg-emerald-500/10' : 'bg-blue-500/10'}`}>
                            <MapPin className={`w-4 h-4 ${b.status === 'active' ? 'text-emerald-400' : 'text-blue-400'}`} />
                          </div>
                          <div>
                            <p className="text-white font-bold text-sm">{b.slot_number}</p>
                            <p className="text-slate-500 text-xs">{b.floor}</p>
                          </div>
                        </div>
                      </td>

                      <td className="table-td">
                        <span className="font-mono font-bold text-white tracking-wider text-sm bg-slate-800/60 px-2 py-0.5 rounded-lg">{b.vehicle_number}</span>
                      </td>

                      <td className="table-td">
                        <span className="flex items-center gap-1.5 text-slate-300 text-sm">
                          <CalendarDays className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {new Date(b.booking_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                      </td>

                      <td className="table-td">
                        <span className="flex items-center gap-1.5 text-slate-300 text-sm">
                          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          {b.booking_time}
                        </span>
                      </td>

                      <td className="table-td"><StatusBadge status={b.status} /></td>

                      <td className="table-td">
                        {b.status === 'active' ? (
                          <button onClick={() => handleCancel(b.id)}
                            className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg text-xs font-semibold transition-all duration-200 border border-red-500/0 hover:border-red-500/20">
                            Cancel
                          </button>
                        ) : <span className="text-slate-600 text-xs">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
