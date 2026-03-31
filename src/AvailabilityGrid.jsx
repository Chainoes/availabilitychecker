import { useState, useRef, useEffect } from 'react';
import { DAYS, generateSlots, formatTime, slotKey } from '../utils/slots';

/**
 * AvailabilityGrid
 *
 * Props:
 *  - intervalMinutes: 30 | 60
 *  - selectedSlots: Set of "Day|HH:MM"
 *  - onToggle(day, time): called when a cell is toggled (student mode)
 *  - readOnly: boolean — if true, disables toggling
 *  - slotMap: { "Day|HH:MM": [userId, ...] }  — for overview coloring
 *  - users: [{ id, name, role }]               — for tooltip lookup
 *  - totalStudents: number                      — for "all available" check
 *  - showOverview: boolean                      — use slotMap coloring instead of personal
 */
export default function AvailabilityGrid({
  intervalMinutes = 60,
  selectedSlots = new Set(),
  onToggle,
  readOnly = false,
  slotMap = {},
  users = [],
  totalStudents = 0,
  showOverview = false,
}) {
  const slots = generateSlots(intervalMinutes);
  const [tooltip, setTooltip] = useState(null); // { day, time, x, y }
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState(null); // 'add' | 'remove'
  const containerRef = useRef(null);

  // Drag-to-select
  function handleMouseDown(day, time, e) {
    if (readOnly) return;
    e.preventDefault();
    const key = slotKey(day, time);
    const mode = selectedSlots.has(key) ? 'remove' : 'add';
    setIsDragging(true);
    setDragMode(mode);
    onToggle?.(day, time, mode);
  }

  function handleMouseEnter(day, time) {
    if (isDragging && !readOnly) {
      onToggle?.(day, time, dragMode);
    }
  }

  useEffect(() => {
    function up() { setIsDragging(false); setDragMode(null); }
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  // Tooltip positioning
  function handleTooltipEnter(day, time, e) {
    if (!showOverview) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    setTooltip({
      day, time,
      x: rect.left - (containerRect?.left ?? 0) + rect.width / 2,
      y: rect.top - (containerRect?.top ?? 0) - 8,
    });
  }

  function getCellStyle(day, time) {
    const key = slotKey(day, time);

    if (showOverview) {
      const available = slotMap[key] ?? [];
      const count = available.length;
      if (count === 0) return 'bg-white/3 hover:bg-white/6 border-white/5';
      if (count === totalStudents && totalStudents > 0) {
        return 'bg-green-400 border-green-300 shadow-lg shadow-green-500/40 animate-pulse-green cursor-pointer';
      }
      const pct = count / Math.max(totalStudents, 1);
      if (pct >= 0.75) return 'bg-brand-500/80 border-brand-400/60 hover:bg-brand-500 cursor-pointer';
      if (pct >= 0.5)  return 'bg-brand-600/60 border-brand-500/40 hover:bg-brand-600/80 cursor-pointer';
      if (pct >= 0.25) return 'bg-brand-700/50 border-brand-600/30 hover:bg-brand-700/70 cursor-pointer';
      return 'bg-brand-900/40 border-brand-800/20 hover:bg-brand-900/60 cursor-pointer';
    }

    // Personal mode
    if (selectedSlots.has(key)) {
      return 'bg-brand-500/90 border-brand-400/70 shadow-md shadow-brand-500/20';
    }
    return readOnly ? 'bg-white/3 border-white/5' : 'bg-white/3 hover:bg-brand-500/20 border-white/5 hover:border-brand-500/30 cursor-pointer';
  }

  // Tooltip content
  function getTooltipContent(day, time) {
    const key = slotKey(day, time);
    const availableIds = slotMap[key] ?? [];
    const students = users.filter(u => u.role === 'student');
    const available = students.filter(u => availableIds.includes(u.id));
    const unavailable = students.filter(u => !availableIds.includes(u.id));
    return { available, unavailable };
  }

  return (
    <div ref={containerRef} className="relative select-none">
      {/* Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          {/* Day headers */}
          <div className="grid grid-cols-8 gap-px mb-1">
            <div className="h-8" /> {/* time column spacer */}
            {DAYS.map(day => (
              <div key={day} className="h-8 flex items-center justify-center">
                <span className="font-display font-600 text-xs text-slate-400 uppercase tracking-widest">{day}</span>
              </div>
            ))}
          </div>

          {/* Time rows */}
          <div className="space-y-px">
            {slots.map((time) => (
              <div key={time} className="grid grid-cols-8 gap-px">
                {/* Time label */}
                <div className="flex items-center justify-end pr-3 h-7">
                  <span className="font-mono text-[10px] text-slate-500">{formatTime(time)}</span>
                </div>

                {/* Day cells */}
                {DAYS.map(day => {
                  const key = slotKey(day, time);
                  const overviewCount = showOverview ? (slotMap[key]?.length ?? 0) : 0;
                  const allAvail = showOverview && totalStudents > 0 && overviewCount === totalStudents;

                  return (
                    <div
                      key={day}
                      onMouseDown={(e) => handleMouseDown(day, time, e)}
                      onMouseEnter={(e) => {
                        handleMouseEnter(day, time);
                        handleTooltipEnter(day, time, e);
                      }}
                      onMouseLeave={() => setTooltip(null)}
                      className={`h-7 rounded-sm border transition-all duration-100 relative ${getCellStyle(day, time)}`}
                    >
                      {allAvail && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-900/60" />
                        </div>
                      )}
                      {showOverview && !allAvail && overviewCount > 0 && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-[9px] font-mono text-white/70">{overviewCount}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && showOverview && (() => {
        const { available, unavailable } = getTooltipContent(tooltip.day, tooltip.time);
        if (available.length === 0 && unavailable.length === 0) return null;
        return (
          <div
            className="absolute z-50 pointer-events-none"
            style={{ left: tooltip.x, top: tooltip.y, transform: 'translate(-50%, -100%)' }}
          >
            <div className="bg-slate-900 border border-white/15 rounded-xl shadow-2xl p-3 min-w-[180px] text-xs">
              <div className="font-display font-600 text-white mb-2 text-center">
                {tooltip.day} · {formatTime(tooltip.time)}
              </div>

              {available.length > 0 && (
                <div className="mb-2">
                  <div className="text-brand-400 font-body mb-1 flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-400" />
                    Available ({available.length})
                  </div>
                  {available.map(u => (
                    <div key={u.id} className="text-slate-300 pl-3 py-0.5">{u.name}</div>
                  ))}
                </div>
              )}

              {unavailable.length > 0 && (
                <div>
                  <div className="text-red-400 font-body mb-1 flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Unavailable ({unavailable.length})
                  </div>
                  {unavailable.map(u => (
                    <div key={u.id} className="text-slate-400 pl-3 py-0.5">{u.name}</div>
                  ))}
                </div>
              )}

              {/* Arrow */}
              <div className="absolute left-1/2 -translate-x-1/2 bottom-0 translate-y-full">
                <div className="border-4 border-transparent border-t-slate-900" />
              </div>
            </div>
          </div>
        );
      })()}

      {/* Legend */}
      {showOverview ? (
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <span className="font-display text-slate-500 uppercase tracking-wider text-[10px]">Legend</span>
          {[
            { color: 'bg-white/5', label: 'None' },
            { color: 'bg-brand-900/40', label: '1–25%' },
            { color: 'bg-brand-700/50', label: '25–50%' },
            { color: 'bg-brand-600/60', label: '50–75%' },
            { color: 'bg-brand-500/80', label: '75–99%' },
            { color: 'bg-green-400', label: 'All available ✓', bright: true },
          ].map(({ color, label, bright }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className={`w-4 h-4 rounded ${color} border border-white/10 ${bright ? 'shadow-sm shadow-green-500/40' : ''}`} />
              <span className={bright ? 'text-green-400 font-body' : ''}>{label}</span>
            </div>
          ))}
        </div>
      ) : !readOnly && (
        <p className="mt-3 text-xs text-slate-500 font-body">
          Click or drag to select/deselect your available times
        </p>
      )}
    </div>
  );
}
