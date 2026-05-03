import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Car, MapPin, CalendarDays, Clock, CheckCircle, Search,
  Zap, Accessibility, AlignJustify, ArrowLeft, Timer,
  Info, ChevronRight, Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';

const RATE = 20; // ₹20/hour

// ── Type config ───────────────────────────────────────────────────────────────
const TYPE_CONFIG = {
  standard: { Icon: Car,           color: 'text-blue-400',    bg: 'bg-blue-500/15',    label: 'Standard' },
  compact:  { Icon: AlignJustify,  color: 'text-emerald-400', bg: 'bg-emerald-500/15', label: 'Compact'  },
  handicap: { Icon: Accessibility, color: 'text-amber-400',   bg: 'bg-amber-500/15',   label: 'Handicap' },
  ev:       { Icon: Zap,           color: 'text-purple-400',  bg: 'bg-purple-500/15',  label: 'EV'       },
};

// ── Duration calculator ───────────────────────────────────────────────────────
const calcDuration = (start, end) => {
  if (!start || !end) return null;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins <= 0) return null;
  const hrs = mins / 60;
  return {
    label: hrs < 1 ? `${mins} min` : `${hrs % 1 === 0 ? hrs : hrs.toFixed(1)} hr`,
    cost:  Math.ceil(hrs * RATE),
  };
};

// ── SlotCard ──────────────────────────────────────────────────────────────────
const SlotCard = ({ slot, selected, onSelect }) => {
  const cfg   = TYPE_CONFIG[slot.slot_type] || TYPE_CONFIG.standard;
  const avail = slot.status === 'available';
  const isSel = selected?.id === slot.id;

  return (
    <button
      onClick={() => avail && onSelect(slot)}
      disabled={!avail}
      className={`relative p-3 rounded-xl border-2 text-left w-full transition-all duration-200 select-none ${
        isSel
          ? 'border-blue-500 bg-blue-500/10 scale-[1.05] shadow-xl'
          : avail
          ? 'border-slate-700/80 bg-slate-800/40 hover:border-slate-600 hover:bg-slate-800/80 hover:scale-[1.02] active:scale-100'
          : 'border-slate-800/50 bg-slate-900/30 opacity-40 cursor-not-allowed'
      }`}
      style={isSel ? { boxShadow: '0 0 0 3px rgba(59,130,246,0.2), 0 8px 32px rgba(59,130,246,0.15)' } : {}}
    >
      {isSel && (
        <div className="absolute -top-2 -right-2 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center shadow-lg animate-bounce-in">
          <CheckCircle className="w-3 h-3 text-white" />
        </div>
      )}
      <div className={`w-7 h-7 ${cfg.bg} rounded-lg flex items-center justify-center mb-2`}>
        <cfg.Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
      </div>
      <p className="text-white font-bold text-sm leading-none">{slot.slot_number}</p>
      <p className="text-slate-500 text-[10px] mt-0.5">{slot.floor}</p>
      <div className="flex items-center gap-1 mt-1.5">
        <span className={`w-1.5 h-1.5 rounded-full ${avail ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
        <span className={`text-[10px] font-semibold ${avail ? 'text-emerald-400' : 'text-red-400'}`}>
          {avail ? 'Free' : 'Taken'}
        </span>
      </div>
    </button>
  );
};

// ── BookingPage ───────────────────────────────────────────────────────────────
const BookingPage = () => {
  const [slots,        setSlots]        = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [form,         setForm]         = useState({ vehicle_number: '', booking_date: '', booking_time: '', end_time: '' });
  const [filter,       setFilter]       = useState('available');
  const [search,       setSearch]       = useState('');
  const [activeFloor,  setActiveFloor]  = useState('all');
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [submitting,   setSubmitting]   = useState(false);
  const navigate = useNavigate();

  const today = new Date().toISOString().split('T')[0];

  const fetchSlots = useCallback(async () => {
    setSlotsLoading(true);
    try {
      const { data } = await API.get('/slots');
      setSlots(data.slots);
    } catch {
      toast.error('Failed to load parking slots');
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => { fetchSlots(); }, [fetchSlots]);

  const floors = useMemo(() => ['all', ...new Set(slots.map(s => s.floor))], [slots]);
  const stats  = useMemo(() => ({
    avail: slots.filter(s => s.status === 'available').length,
    occ:   slots.filter(s => s.status !== 'available').length,
  }), [slots]);

  const displayed = slots.filter((s) => {
    const mFloor  = activeFloor === 'all' || s.floor === activeFloor;
    const mFilter = filter === 'all' || s.status === filter;
    const mSearch = s.slot_number.toLowerCase().includes(search.toLowerCase()) ||
                    s.floor.toLowerCase().includes(search.toLowerCase());
    return mFloor && mFilter && mSearch;
  });

  const duration = calcDuration(form.booking_time, form.end_time);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot)             { toast.error('Please select a parking slot');  return; }
    if (!form.vehicle_number.trim()) { toast.error('Enter your vehicle number');     return; }
    if (!form.booking_date)        { toast.error('Select a booking date');          return; }
    if (!form.booking_time)        { toast.error('Select a booking time');          return; }

    setSubmitting(true);
    try {
      await API.post('/bookings', {
        slot_id:        selectedSlot.id,
        vehicle_number: form.vehicle_number.trim(),
        booking_date:   form.booking_date,
        booking_time:   form.booking_time,
        end_time:       form.end_time || undefined,
      });
      toast.success('Slot booked successfully! 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-950 pb-16">
      <div className="fixed pointer-events-none inset-0 overflow-hidden -z-0">
        <div className="absolute top-1/3 right-0 w-72 h-72 bg-purple-500/4 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-0 w-72 h-72 bg-blue-500/4 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Header ─────────────────────────────────── */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-black text-white">Book a Parking Slot</h1>
            <p className="text-slate-500 text-sm mt-0.5">Select an available slot and fill in your vehicle details</p>
          </div>
          {!slotsLoading && (
            <div className="hidden sm:flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-bold text-emerald-400">{stats.avail} Free</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-500/20">
                <span className="w-2 h-2 rounded-full bg-red-400" />
                <span className="text-xs font-bold text-red-400">{stats.occ} Taken</span>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left: slot grid ─────────────────────────── */}
          <div className="lg:col-span-2 card overflow-hidden flex flex-col">

            {/* Filters */}
            <div className="p-4 border-b border-slate-800/80 space-y-3 bg-slate-800/20">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search slot or floor…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="input-field pl-9 py-2 text-sm"
                  />
                </div>
                <div className="flex gap-1.5">
                  {['all', 'available', 'occupied'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all duration-200 ${
                        filter === f
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                          : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Floor tabs */}
              {floors.length > 2 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Layers className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  {floors.map((fl) => {
                    const cnt = fl === 'all'
                      ? slots.filter(s => filter === 'all' || s.status === filter).length
                      : slots.filter(s => s.floor === fl && (filter === 'all' || s.status === filter)).length;
                    return (
                      <button
                        key={fl}
                        onClick={() => setActiveFloor(fl)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all duration-200 ${
                          activeFloor === fl
                            ? 'bg-slate-700 text-white border border-slate-600'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60 border border-transparent'
                        }`}
                      >
                        {fl === 'all' ? 'All Floors' : `${fl} Floor`}
                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                          activeFloor === fl ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-400'
                        }`}>{cnt}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Slot grid */}
            <div className="p-4 flex-1">
              {slotsLoading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                  {[...Array(15)].map((_, i) => (
                    <div key={i} className="h-24 rounded-xl bg-slate-800 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                  ))}
                </div>
              ) : displayed.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <Car className="w-12 h-12 text-slate-700 mb-3" />
                  <p className="text-slate-500 text-sm">No slots match your filters</p>
                  <button
                    onClick={() => { setSearch(''); setFilter('available'); setActiveFloor('all'); }}
                    className="mt-3 text-xs text-blue-400 hover:underline"
                  >Clear filters</button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
                  {displayed.map((slot, i) => (
                    <div key={slot.id} className="animate-fade-in" style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}>
                      <SlotCard slot={slot} selected={selectedSlot} onSelect={setSelectedSlot} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Legend */}
            <div className="px-4 pb-4 pt-3 border-t border-slate-800/60 flex flex-wrap gap-4">
              {[
                { dot: 'bg-emerald-400 animate-pulse', label: 'Available' },
                { dot: 'bg-red-400',    label: 'Occupied'  },
                { dot: 'bg-blue-400',   label: 'Selected'  },
                { dot: 'bg-amber-400',  label: 'Handicap'  },
                { dot: 'bg-purple-400', label: 'EV Slot'   },
              ].map(({ dot, label }) => (
                <span key={label} className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span className={`w-2 h-2 rounded-full ${dot}`} />
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* ── Right: booking form ──────────────────────── */}
          <div className="space-y-4">

            {/* Selected slot preview */}
            {selectedSlot ? (
              <div className="card p-4 border-blue-500/30 bg-gradient-to-br from-blue-500/8 to-transparent animate-bounce-in">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-blue-400 font-black uppercase tracking-widest">Selected Slot</p>
                  <button onClick={() => setSelectedSlot(null)} className="text-slate-500 hover:text-slate-300 text-xs transition-colors px-2 py-0.5 hover:bg-slate-800 rounded-lg">✕ Clear</button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-blue-500/15 rounded-2xl flex items-center justify-center border border-blue-500/20">
                    <MapPin className="w-7 h-7 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-white font-black text-2xl leading-none">{selectedSlot.slot_number}</p>
                    <p className="text-slate-400 text-xs mt-1">{selectedSlot.floor} Floor</p>
                    <span className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-xs font-bold ${TYPE_CONFIG[selectedSlot.slot_type]?.bg || 'bg-blue-500/15'} ${TYPE_CONFIG[selectedSlot.slot_type]?.color || 'text-blue-400'}`}>
                      {TYPE_CONFIG[selectedSlot.slot_type]?.label || 'Standard'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card p-5 border-dashed border-slate-700 text-center bg-slate-900/30">
                <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto mb-3 border border-slate-700">
                  <MapPin className="w-6 h-6 text-slate-600" />
                </div>
                <p className="text-slate-400 text-sm font-semibold">Select a slot from the grid</p>
                <p className="text-slate-600 text-xs mt-1">Click any green slot to select it</p>
              </div>
            )}

            {/* Booking form */}
            <div className="card p-5">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-500/15 flex items-center justify-center">
                  <CalendarDays className="w-3.5 h-3.5 text-blue-400" />
                </div>
                Booking Details
              </h3>
              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>

                <div>
                  <label className="label">Vehicle Number</label>
                  <div className="relative">
                    <Car className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    <input
                      type="text"
                      value={form.vehicle_number}
                      onChange={(e) => setForm((p) => ({ ...p, vehicle_number: e.target.value.toUpperCase() }))}
                      placeholder="e.g. DL01AB1234"
                      maxLength={15}
                      className="input-field pl-10 font-mono uppercase tracking-widest"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Booking Date</label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                    <input
                      type="date"
                      value={form.booking_date}
                      min={today}
                      onChange={(e) => setForm((p) => ({ ...p, booking_date: e.target.value }))}
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Start Time</label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                      <input
                        type="time"
                        value={form.booking_time}
                        onChange={(e) => setForm((p) => ({ ...p, booking_time: e.target.value }))}
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">End Time <span className="text-slate-600 font-normal text-[10px]">(opt)</span></label>
                    <div className="relative">
                      <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                      <input
                        type="time"
                        value={form.end_time}
                        onChange={(e) => setForm((p) => ({ ...p, end_time: e.target.value }))}
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Duration & cost calculator */}
                {duration && (
                  <div className="rounded-xl bg-gradient-to-br from-purple-500/10 to-blue-500/5 border border-purple-500/20 p-3 animate-slide-up">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Timer className="w-4 h-4 text-purple-400 shrink-0" />
                        <span className="text-xs text-slate-400">Duration:</span>
                        <span className="text-sm font-bold text-white">{duration.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                        <span className="text-xs text-slate-400">Est.</span>
                        <span className="text-sm font-black text-emerald-400">₹{duration.cost}</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1">
                      <Info className="w-3 h-3 shrink-0" /> Based on ₹{RATE}/hr standard rate
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !selectedSlot}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 mt-1 ${
                    !selectedSlot
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                      : 'btn-primary'
                  }`}
                >
                  {submitting ? (
                    <><div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" /> Booking…</>
                  ) : (
                    <><CheckCircle className="w-4 h-4" /> Confirm Booking {selectedSlot && <ChevronRight className="w-4 h-4" />}</>
                  )}
                </button>
                {!selectedSlot && (
                  <p className="text-center text-slate-500 text-xs">← Select a slot first</p>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingPage;
