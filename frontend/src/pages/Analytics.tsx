import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { 
  TrendingUp, 
  Clock, 
  Users, 
  AlertTriangle,
  FolderOpen
} from 'lucide-react';

export default function Analytics() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // States for different data endpoints
  const [teamPerformance, setTeamPerformance] = useState<any[]>([]);
  const [categoryStats, setCategoryStats] = useState<any[]>([]);
  const [volumeTrend, setVolumeTrend] = useState<any[]>([]);
  const [hourlyVolume, setHourlyVolume] = useState<any[]>([]);
  const [daysFilter, setDaysFilter] = useState(30);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        setLoading(true);
        setError(null);
        
        const [teams, categories, trend, hourly] = await Promise.all([
          api.getTeamPerformance(),
          api.getCategoryStats(),
          api.getVolumeTrend(daysFilter),
          api.getHourlyVolume()
        ]);

        setTeamPerformance(teams);
        setCategoryStats(categories);
        setVolumeTrend(trend);
        setHourlyVolume(hourly);
      } catch (err: any) {
        console.error(err);
        setError('Failed to load advanced analytics. Please check backend connection.');
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, [daysFilter]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          ))}
        </div>
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center text-red-650 mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Connection Failure</h2>
        <p className="text-slate-500 max-w-md mb-6">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-all"
        >
          Retry Load
        </button>
      </div>
    );
  }

  // ─── SVG Volume Trend Graph Helper ──────────────────────────────────────────
  const renderVolumeTrendGraph = () => {
    if (volumeTrend.length === 0) return <div className="text-center py-10 text-xs">No volume data.</div>;
    
    // Width and height of SVG viewport
    const width = 800;
    const height = 240;
    const padding = 40;
    
    const maxVal = Math.max(...volumeTrend.map(v => v.count || 1)) + 2;
    const minVal = 0;
    
    // Create points coordinates
    const points = volumeTrend.map((v, index) => {
      const x = padding + (index * (width - 2 * padding)) / (volumeTrend.length - 1);
      // Inverse y since SVG (0,0) is top-left
      const y = height - padding - ((v.count - minVal) / (maxVal - minVal)) * (height - 2 * padding);
      return { x, y, label: v.date, value: v.count };
    });

    const pathD = points.reduce((acc, p, idx) => {
      return acc + `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y} `;
    }, '');

    // Area coordinates under the curve
    const areaD = points.length > 0 
      ? `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z` 
      : '';

    return (
      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[600px] h-auto overflow-visible">
          {/* Y Axis grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => {
            const y = padding + r * (height - 2 * padding);
            const gridVal = Math.round(maxVal - r * (maxVal - minVal));
            return (
              <g key={idx} className="opacity-40">
                <line 
                  x1={padding} 
                  y1={y} 
                  x2={width - padding} 
                  y2={y} 
                  className="stroke-slate-200 dark:stroke-slate-800" 
                  strokeWidth="1" 
                  strokeDasharray="4 4"
                />
                <text 
                  x={padding - 10} 
                  y={y + 4} 
                  textAnchor="end" 
                  className="fill-slate-400 font-semibold text-[10px]"
                >
                  {gridVal}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {areaD && (
            <path 
              d={areaD} 
              className="fill-indigo-600/5 dark:fill-indigo-400/10" 
            />
          )}

          {/* Line stroke */}
          {pathD && (
            <path 
              d={pathD} 
              fill="none" 
              className="stroke-indigo-650 dark:stroke-indigo-400" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            />
          )}

          {/* Data Circles */}
          {points.map((p, idx) => {
            // Show only a subset of circles to prevent clutter if many days
            const showDetails = volumeTrend.length < 15 || idx % 2 === 0 || idx === volumeTrend.length - 1;
            if (!showDetails) return null;
            
            return (
              <g key={idx} className="group cursor-pointer">
                <circle 
                  cx={p.x} 
                  cy={p.y} 
                  r="4" 
                  className="fill-white stroke-indigo-600 dark:stroke-indigo-400 hover:r-6 transition-all duration-150" 
                  strokeWidth="2"
                />
                
                {/* Custom hover tooltip */}
                <title>{`${p.label}: ${p.value} tickets`}</title>
              </g>
            );
          })}

          {/* X Axis Labels */}
          {points.map((p, idx) => {
            // Show labels selectively
            const labelGap = Math.ceil(volumeTrend.length / 5);
            if (idx % labelGap !== 0 && idx !== volumeTrend.length - 1) return null;
            
            // Format date string short (e.g. 2026-06-15 -> 06-15)
            const dateParts = p.label.split('-');
            const shortLabel = dateParts.length >= 3 ? `${dateParts[1]}/${dateParts[2]}` : p.label;
            
            return (
              <text 
                key={idx}
                x={p.x} 
                y={height - padding + 20} 
                textAnchor="middle" 
                className="fill-slate-400 font-semibold text-[10px]"
              >
                {shortLabel}
              </text>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Advanced Analytics
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Historical response trend metrics and agent workload insights.
          </p>
        </div>

        {/* Days Filter */}
        <div className="flex gap-1.5 p-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDaysFilter(d)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                daysFilter === d
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend Graph Widget */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              <h3 className="font-bold text-slate-900 dark:text-white">Inbound Ticket Arrival Trend</h3>
            </div>
            <span className="text-[10px] uppercase font-bold text-slate-400">Total volume history</span>
          </div>

          <div className="pt-4">
            {renderVolumeTrendGraph()}
          </div>
        </div>

        {/* Hourly Volume Distribution (line bar chart) */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-900 dark:text-white">Hourly Arrival Profile</h3>
          </div>

          <div className="space-y-3">
            {hourlyVolume.length > 0 ? (
              // Show top hours
              hourlyVolume.slice(0, 6).map((h, idx) => {
                const maxH = Math.max(...hourlyVolume.map(hv => hv.count || 1));
                const ratio = ((h.count || 0) / maxH) * 100;
                
                return (
                  <div key={h.hour ?? idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-600 dark:text-slate-450">Hour {h.hour}:00 UTC</span>
                      <span className="font-bold text-slate-800 dark:text-slate-250">{h.count} tickets</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-550 dark:bg-indigo-400 rounded-full transition-all duration-350"
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-slate-400 py-10 text-xs">No hourly patterns found.</div>
            )}
          </div>
          <div className="text-[10px] text-slate-450 border-t border-slate-100 dark:border-slate-800 pt-3">
            Utilized for staff scheduling during high-volume periods.
          </div>
        </div>
      </div>

      {/* Team Workload & Category Performance row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Team performance metrics */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-900 dark:text-white">Router Workloads & Team Metrics</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-150 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Target Team</th>
                  <th className="py-2.5 px-3">Queue Cases</th>
                  <th className="py-2.5 px-3">SLA Violations</th>
                  <th className="py-2.5 px-3 text-right">Avg Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-350">
                {teamPerformance.length > 0 ? (
                  teamPerformance.map((t, idx) => (
                    <tr key={t.assigned_team || idx} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/20">
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">{t.assigned_team || 'Unassigned'}</td>
                      <td className="py-3 px-3">{t.total_tickets || 0}</td>
                      <td className="py-3 px-3 font-bold text-rose-500">
                        {((t.sla_breach_rate || 0) * 100).toFixed(0)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {t.avg_resolution_hours ? `${t.avg_resolution_hours.toFixed(1)}h` : '12.0h'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-1000">No team metrics available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category distribution performance */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-900 dark:text-white">Classification Performance</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-150 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Classified Category</th>
                  <th className="py-2.5 px-3">Aggregated volume</th>
                  <th className="py-2.5 px-3">SLA Violations</th>
                  <th className="py-2.5 px-3 text-right">Avg Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-350">
                {categoryStats.length > 0 ? (
                  categoryStats.map((c, idx) => (
                    <tr key={c.category || idx} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/20">
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">{c.category || 'Other'}</td>
                      <td className="py-3 px-3">{c.total_tickets || 0}</td>
                      <td className="py-3 px-3 font-bold text-rose-500">
                        {((c.sla_breach_rate || 0) * 100).toFixed(0)}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {c.avg_resolution_hours ? `${c.avg_resolution_hours.toFixed(1)}h` : '12.0h'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-1000">No category stats available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
