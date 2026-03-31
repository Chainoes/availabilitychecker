import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import AvailabilityGrid from '../components/AvailabilityGrid';
import api from '../utils/api';
import { DAYS } from '../utils/slots';

export default function AdminDashboard() {
  const [intervalMinutes, setIntervalMinutes] = useState(60);
  const [slotMap, setSlotMap] = useState({});
  const [users, setUsers] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users'
  const [updatingInterval, setUpdatingInterval] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function load() {
      try {
        const [settingsRes, allRes] = await Promise.all([
          api.get('/settings'),
          api.get('/availability/all'),
        ]);
        setIntervalMinutes(settingsRes.data.interval_minutes);
        setSlotMap(allRes.data.slotMap);
        setUsers(allRes.data.users);
        setTotalStudents(allRes.data.totalStudents);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [refreshKey]);

  async function handleIntervalChange(val) {
    setUpdatingInterval(true);
    try {
      await api.patch('/settings', { interval_minutes: val });
      setIntervalMinutes(val);
      setRefreshKey(k => k + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingInterval(false);
    }
  }

  async function handleDeleteUser(id) {
    if (!confirm('Remove this user and all their availability data?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/users/${id}`);
      setRefreshKey(k => k + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  }

  // Compute best times (slots where all students are free)
  const bestSlots = (() => {
    if (totalStudents === 0) return [];
    return Object.entries(slotMap)
      .filter(([, ids]) => ids.length === totalStudents)
      .map(([key]) => key)
      .slice(0, 10);
  })();

  if (loading) return <LoadingScreen />;

  const students = users.filter(u => u.role === 'student');

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">

        {/* Header */}
        <div className="mb-8 animate-slide-up">
          <h1 className="font-display text-2xl font-800 text-white">Admin Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">View group availability and manage your event settings.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 animate-slide-up" style={{ animationDelay: '60ms' }}>
          <StatCard icon="👥" label="Students" value={students.length} />
          <StatCard icon="🟢" label="Perfect slots" value={bestSlots.length} green={bestSlots.length > 0} />
          <StatCard icon="📊" label="Total responses" value={Object.values(slotMap).reduce((a, b) => a + b.length, 0)} />
          <StatCard icon="⏱" label="Interval" value={`${intervalMinutes}m`} />
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white/5 rounded-xl p-1 w-fit">
          {[
            { id: 'overview', label: 'Group Overview' },
            { id: 'users', label: 'Manage Users' },
            { id: 'settings', label: 'Settings' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-body transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-brand-500 text-slate-950 font-500 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ── */}
        {activeTab === 'overview' && (
          <div className="animate-fade-in space-y-6">
            {/* Best times banner */}
            {bestSlots.length > 0 && (
              <div className="rounded-2xl border border-green-500/30 bg-green-500/10 px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">🎉</span>
                  <div>
                    <h3 className="font-display font-700 text-green-300">Everyone's free!</h3>
                    <p className="text-green-400/80 text-sm mt-0.5">
                      {bestSlots.length} time slot{bestSlots.length !== 1 ? 's' : ''} work for all {totalStudents} student{totalStudents !== 1 ? 's' : ''}. 
                      Bright green cells = perfect attendance.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {totalStudents === 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/3 px-5 py-6 text-center">
                <p className="text-slate-400 text-sm">No students have registered yet. Share the signup link!</p>
              </div>
            )}

            <div className="card">
              <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <div>
                  <h2 className="font-display font-700 text-white">Group Availability</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Hover a cell to see who can and can't make it</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">{students.length} student{students.length !== 1 ? 's' : ''}</span>
                  <span className="font-mono text-slate-500 bg-white/5 px-2 py-0.5 rounded-md border border-white/8">{intervalMinutes}min</span>
                </div>
              </div>
              <AvailabilityGrid
                intervalMinutes={intervalMinutes}
                slotMap={slotMap}
                users={users}
                totalStudents={totalStudents}
                showOverview
                readOnly
              />
            </div>
          </div>
        )}

        {/* ── USERS TAB ── */}
        {activeTab === 'users' && (
          <div className="card animate-fade-in">
            <h2 className="font-display font-700 text-white mb-5">Registered Students</h2>
            {students.length === 0 ? (
              <p className="text-slate-400 text-sm py-6 text-center">No students yet.</p>
            ) : (
              <div className="space-y-2">
                {students.map(u => {
                  const submittedSlots = Object.values(slotMap).filter(ids => ids.includes(u.id)).length;
                  return (
                    <div key={u.id} className="flex items-center justify-between bg-white/3 hover:bg-white/5 border border-white/8 rounded-xl px-4 py-3 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400 text-xs font-display font-700">
                          {u.name[0].toUpperCase()}
                        </div>
                        <div>
                          <div className="font-body font-500 text-slate-200 text-sm">{u.name}</div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-mono px-2 py-0.5 rounded-md border ${
                          submittedSlots > 0
                            ? 'bg-brand-500/15 text-brand-400 border-brand-500/20'
                            : 'bg-white/5 text-slate-500 border-white/10'
                        }`}>
                          {submittedSlots} slot{submittedSlots !== 1 ? 's' : ''}
                        </span>
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          disabled={deletingId === u.id}
                          className="text-slate-500 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-red-500/10"
                        >
                          {deletingId === u.id ? (
                            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── SETTINGS TAB ── */}
        {activeTab === 'settings' && (
          <div className="card animate-fade-in max-w-lg">
            <h2 className="font-display font-700 text-white mb-1">Settings</h2>
            <p className="text-sm text-slate-400 mb-6">Changing the interval resets how the grid is divided.</p>

            <div>
              <label className="block text-xs text-slate-400 mb-3 uppercase tracking-wider font-display">
                Time slot interval
              </label>
              <div className="flex gap-3">
                {[30, 60].map(val => (
                  <button
                    key={val}
                    onClick={() => handleIntervalChange(val)}
                    disabled={updatingInterval}
                    className={`flex-1 py-4 rounded-xl border text-sm font-display font-600 transition-all duration-200 ${
                      intervalMinutes === val
                        ? 'bg-brand-500/20 border-brand-500/50 text-brand-300 shadow shadow-brand-500/20'
                        : 'bg-white/3 border-white/10 text-slate-400 hover:bg-white/6 hover:text-slate-200'
                    }`}
                  >
                    {val === 30 ? '30 minutes' : '1 hour'}
                    {intervalMinutes === val && (
                      <div className="text-[10px] text-brand-500 mt-0.5 font-mono">active</div>
                    )}
                  </button>
                ))}
              </div>
              {updatingInterval && (
                <p className="text-xs text-brand-400 mt-3 flex items-center gap-2">
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Updating…
                </p>
              )}
            </div>

            {/* Seed admin hint */}
            <div className="mt-8 bg-white/3 border border-white/8 rounded-xl p-4">
              <h3 className="font-display font-600 text-slate-300 text-sm mb-2">Create another admin</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                POST to <code className="font-mono text-brand-400 bg-brand-500/10 px-1 rounded">/api/auth/seed-admin</code> with{' '}
                <code className="font-mono text-brand-400 bg-brand-500/10 px-1 rounded">{'{ secret, name, email, password }'}</code>
                {' '}where secret equals your <code className="font-mono text-brand-400 bg-brand-500/10 px-1 rounded">JWT_SECRET</code>.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ icon, label, value, green = false }) {
  return (
    <div className={`glass rounded-xl px-4 py-3 flex items-center gap-3 ${green ? 'border-green-500/30 bg-green-500/5' : ''}`}>
      <span className="text-xl">{icon}</span>
      <div>
        <div className={`font-display font-700 text-lg leading-none ${green ? 'text-green-400' : 'text-white'}`}>{value}</div>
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
          Loading dashboard…
        </div>
      </div>
    </div>
  );
}
