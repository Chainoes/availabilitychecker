import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import AvailabilityGrid from '../components/AvailabilityGrid';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { slotKey } from '../utils/slots';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Fetch settings + my availability
  useEffect(() => {
    async function load() {
      try {
        const [settingsRes, mineRes] = await Promise.all([
          api.get('/settings'),
          api.get('/availability/mine'),
        ]);
        setIntervalMinutes(settingsRes.data.interval_minutes);
        const keys = new Set(mineRes.data.map(s => slotKey(s.day, s.time_slot)));
        setSelected(keys);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleToggle = useCallback((day, time, mode) => {
    const key = slotKey(day, time);
    setSelected(prev => {
      const next = new Set(prev);
      if (mode === 'add') next.add(key);
      else next.delete(key);
      return next;
    });
    setSaved(false);
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const slots = Array.from(selected).map(k => {
        const [day, time_slot] = k.split('|');
        return { day, time_slot };
      });
      await api.put('/availability/mine', { slots });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  function handleClearAll() {
    setSelected(new Set());
    setSaved(false);
  }

  if (loading) return <LoadingScreen />;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="mb-8 animate-slide-up">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-800 text-white">
                Hey, {user.name.split(' ')[0]} 👋
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Mark the times you're available this week. Click or drag to select.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleClearAll}
                className="btn-ghost text-xs"
              >
                Clear all
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn-primary flex items-center gap-2"
              >
                {saving ? (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                ) : saved ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                )}
                {saved ? 'Saved!' : 'Save'}
              </button>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6 animate-slide-up" style={{ animationDelay: '80ms' }}>
          <StatCard
            label="Slots selected"
            value={selected.size}
            icon="🟩"
          />
          <StatCard
            label="Hours available"
            value={((selected.size * intervalMinutes) / 60).toFixed(1)}
            icon="⏱"
          />
          <StatCard
            label="Interval"
            value={`${intervalMinutes}min`}
            icon="📐"
            className="hidden sm:flex"
          />
        </div>

        {/* Grid card */}
        <div className="card animate-fade-in" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-700 text-white">Your Availability</h2>
            <span className="font-mono text-xs text-slate-500 bg-white/5 px-2.5 py-1 rounded-lg border border-white/8">
              {intervalMinutes}min slots
            </span>
          </div>
          <AvailabilityGrid
            intervalMinutes={intervalMinutes}
            selectedSlots={selected}
            onToggle={handleToggle}
          />
        </div>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon, className = '' }) {
  return (
    <div className={`glass rounded-xl px-4 py-3 flex items-center gap-3 ${className}`}>
      <span className="text-xl">{icon}</span>
      <div>
        <div className="font-display font-700 text-white text-lg leading-none">{value}</div>
        <div className="text-xs text-slate-500 mt-0.5">{label}</div>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <svg className="w-5 h-5 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          Loading your schedule…
        </div>
      </div>
    </div>
  );
}
