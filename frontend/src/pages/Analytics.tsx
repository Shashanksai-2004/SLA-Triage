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
      <div className="space-y-6">
        <div className="h-10 shimmer rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 shimmer rounded-xl" />
          ))}
        </div>
        <div className="h-96 shimmer rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center animate-scale-in">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mb-4 shadow-sm">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">Connection Failure</h2>
        <p className="text-muted-foreground font-medium max-w-md mb-6">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-bold shadow-sm transition-colors"
        >
          Retry Load
        </button>
      </div>
    );
  }

  // ─── SVG Volume Trend Graph Helper ──────────────────────────────────────────
  const renderVolumeTrendGraph = () => {
    if (volumeTrend.length === 0) return <div className="text-center py-10 text-xs font-medium text-muted-foreground">No volume data available.</div>;
    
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
      <div className="relative w-full overflow-x-auto custom-scrollbar">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[600px] h-auto overflow-visible group">
          {/* Y Axis grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((r, idx) => {
            const y = padding + r * (height - 2 * padding);
            const gridVal = Math.round(maxVal - r * (maxVal - minVal));
            return (
              <g key={idx}>
                <line 
                  x1={padding} 
                  y1={y} 
                  x2={width - padding} 
                  y2={y} 
                  className="stroke-border/50 transition-colors group-hover:stroke-border" 
                  strokeWidth="1" 
                  strokeDasharray="4 4"
                />
                <text 
                  x={padding - 10} 
                  y={y + 4} 
                  textAnchor="end" 
                  className="fill-muted-foreground font-bold font-mono text-[10px]"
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
              className="fill-primary/5 transition-colors duration-500" 
            />
          )}

          {/* Line stroke with draw animation */}
          {pathD && (
            <path 
              d={pathD} 
              fill="none" 
              className="stroke-primary drop-shadow-[0_4px_10px_rgba(79,70,229,0.3)] transition-all duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]" 
              strokeWidth="3" 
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
              <g key={idx} className="cursor-pointer">
                <circle 
                  cx={p.x} 
                  cy={p.y} 
                  r="4" 
                  className="fill-background stroke-primary hover:r-[6px] transition-all duration-300 shadow-sm" 
                  strokeWidth="2.5"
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
                className="fill-muted-foreground font-bold font-mono text-[10px] uppercase tracking-wider"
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
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Advanced Analytics
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">
            Historical response trend metrics and agent workload insights.
          </p>
        </div>

        {/* Days Filter */}
        <div className="flex gap-2 p-1.5 bg-muted/50 border border-border rounded-xl shadow-sm">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDaysFilter(d)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                daysFilter === d
                  ? 'bg-card text-foreground shadow-sm border border-border'
                  : 'text-muted-foreground hover:bg-card/50 hover:text-foreground border border-transparent'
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
        <div className="lg:col-span-2 p-6 rounded-xl border border-border bg-card shadow-sm space-y-4 animate-slide-up delay-100 relative overflow-hidden">
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-4.5 h-4.5 text-primary" />
              </div>
              <h3 className="font-bold text-foreground text-lg">Inbound Ticket Arrival Trend</h3>
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Total volume history</span>
          </div>

          <div className="pt-6 relative z-10">
            {renderVolumeTrendGraph()}
          </div>
        </div>

        {/* Hourly Volume Distribution (line bar chart) */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 animate-slide-up delay-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Clock className="w-4.5 h-4.5 text-amber-500" />
            </div>
            <h3 className="font-bold text-foreground text-lg">Hourly Arrival Profile</h3>
          </div>

          <div className="space-y-4 pt-2">
            {hourlyVolume.length > 0 ? (
              // Show top hours
              hourlyVolume.slice(0, 6).map((h, idx) => {
                const maxH = Math.max(...hourlyVolume.map(hv => hv.count || 1));
                const ratio = ((h.count || 0) / maxH) * 100;
                
                return (
                  <div key={h.hour ?? idx} className="space-y-1.5 group">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-muted-foreground group-hover:text-amber-500 transition-colors">Hour {h.hour}:00 UTC</span>
                      <span className="text-foreground font-mono">{h.count} tickets</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-amber-500 rounded-full transition-all duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]"
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-muted-foreground py-10 text-sm font-medium">No hourly patterns found.</div>
            )}
          </div>
          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-t border-border/50 pt-4 text-center">
            Utilized for staff scheduling
          </div>
        </div>
      </div>

      {/* Team Workload & Category Performance row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Team performance metrics */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 animate-slide-up delay-300">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <Users className="w-4.5 h-4.5 text-emerald-500" />
            </div>
            <h3 className="font-bold text-foreground text-lg">Router Workloads & Metrics</h3>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-black uppercase tracking-wider">
                  <th className="py-3 px-4">Target Team</th>
                  <th className="py-3 px-4">Queue Cases</th>
                  <th className="py-3 px-4">SLA Violations</th>
                  <th className="py-3 px-4 text-right">Avg Response</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {teamPerformance.length > 0 ? (
                  teamPerformance.map((t, idx) => (
                    <tr key={t.assigned_team || idx} className="border-b border-border/40 hover:bg-muted/50 transition-colors">
                      <td className="py-4 px-4 font-bold text-foreground">{t.assigned_team || 'Unassigned'}</td>
                      <td className="py-4 px-4 font-mono font-medium">{t.total_tickets || 0}</td>
                      <td className="py-4 px-4 font-black text-destructive font-mono">
                        {((t.sla_breach_rate || 0) * 100).toFixed(0)}%
                      </td>
                      <td className="py-4 px-4 text-right font-black text-emerald-500 font-mono">
                        {t.avg_resolution_hours ? `${t.avg_resolution_hours.toFixed(1)}h` : '12.0h'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-muted-foreground font-medium text-sm">No team metrics available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category distribution performance */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm space-y-6 animate-slide-up delay-400">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
              <FolderOpen className="w-4.5 h-4.5 text-indigo-500" />
            </div>
            <h3 className="font-bold text-foreground text-lg">Classification Performance</h3>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-muted-foreground font-black uppercase tracking-wider">
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Volume</th>
                  <th className="py-3 px-4">SLA Violations</th>
                  <th className="py-3 px-4 text-right">Avg Response</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {categoryStats.length > 0 ? (
                  categoryStats.map((c, idx) => (
                    <tr key={c.category || idx} className="border-b border-border/40 hover:bg-muted/50 transition-colors">
                      <td className="py-4 px-4 font-bold text-foreground">{c.category || 'Other'}</td>
                      <td className="py-4 px-4 font-mono font-medium">{c.total_tickets || 0}</td>
                      <td className="py-4 px-4 font-black text-destructive font-mono">
                        {((c.sla_breach_rate || 0) * 100).toFixed(0)}%
                      </td>
                      <td className="py-4 px-4 text-right font-black text-indigo-500 font-mono">
                        {c.avg_resolution_hours ? `${c.avg_resolution_hours.toFixed(1)}h` : '12.0h'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-muted-foreground font-medium text-sm">No category stats available.</td>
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
