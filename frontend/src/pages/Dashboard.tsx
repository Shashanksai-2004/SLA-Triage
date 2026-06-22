import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Ticket, AnalyticsSummary } from '../types';
import { 
  Inbox, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight,
  Zap,
  Activity
} from 'lucide-react';

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [categoryStats, setCategoryStats] = useState<any[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [sumData, ticketsData, catData] = await Promise.all([
          api.getSummary(),
          api.getTickets({ page: 1, page_size: 5 }),
          api.getCategoryStats(),
        ]);
        setSummary(sumData);
        setRecentTickets(ticketsData.tickets);
        setCategoryStats(catData.slice(0, 5));
      } catch (err: any) {
        console.error(err);
        setError('Failed to fetch dashboard data. Make sure the backend is running.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-10 shimmer rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 shimmer rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 shimmer rounded-xl" />
          <div className="h-96 shimmer rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mb-4 shadow-sm">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">Connection Failure</h2>
        <p className="text-muted-foreground max-w-md mb-6">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  // Highlight KPI details
  const cards = [
    {
      title: 'Total Tickets',
      value: summary?.total_tickets ?? 0,
      description: 'Accumulated cases',
      icon: Inbox,
      color: 'text-primary',
      bgColor: 'bg-primary/10 border-primary/20',
      trend: '+12%',
      trendUp: true
    },
    {
      title: 'Open / In Progress',
      value: (summary?.open_tickets ?? 0) + (summary?.in_progress_tickets ?? 0),
      description: `${summary?.open_tickets ?? 0} open, ${summary?.in_progress_tickets ?? 0} in progress`,
      icon: Clock,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10 border-amber-500/20',
      trend: '-2.4%',
      trendUp: false
    },
    {
      title: 'SLA Breach Rate',
      value: `${((summary?.sla_breach_rate ?? 0) * 100).toFixed(1)}%`,
      description: `${summary?.sla_breaches ?? 0} breaches total`,
      icon: AlertTriangle,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10 border-destructive/20',
      trend: '-0.8%',
      trendUp: false
    },
    {
      title: 'Avg Resolution Time',
      value: summary?.avg_resolution_hours ? `${summary.avg_resolution_hours.toFixed(1)}h` : 'N/A',
      description: 'Target SLA: <24h',
      icon: CheckCircle2,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      trend: '-1.5h',
      trendUp: true
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Triage Operations
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">
            System overview and machine learning ticket routing analytics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link 
            to="/predictions"
            className="group flex items-center gap-2 px-4 py-2.5 bg-card hover:bg-muted border border-border text-foreground rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            <Activity className="w-4 h-4 text-primary group-hover:animate-pulse" />
            System Health
          </Link>
          <Link 
            to="/predictions"
            className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-semibold transition-all shadow-sm hover:shadow-md hover:shadow-primary/20"
          >
            <Zap className="w-4 h-4" />
            Sandbox Predictor
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <div 
              key={c.title}
              className={`p-6 rounded-xl border border-border bg-card flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow relative overflow-hidden animate-slide-up delay-${(idx + 1) * 100}`}
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {c.title}
                  </span>
                  <div className="text-3xl font-black text-foreground font-mono tracking-tight">
                    {c.value}
                  </div>
                </div>
                <div className={`p-2.5 rounded-lg border ${c.bgColor} ${c.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-5 pt-4 border-t border-border/50 flex items-center justify-between text-xs text-muted-foreground font-medium">
                <span>{c.description}</span>
                <span className={`font-bold ${c.trendUp ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {c.trend}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts & Mini Table Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category distribution */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between animate-slide-up delay-400">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-foreground">Volume by Category</h3>
                <p className="text-xs text-muted-foreground font-medium mt-1">Total tickets categorized by SLA system</p>
              </div>
            </div>
            
            {/* Custom SVG Horizontal Chart */}
            <div className="space-y-5">
              {categoryStats.length > 0 ? (
                categoryStats.map((cat, idx) => {
                  const maxVal = Math.max(...categoryStats.map(c => c.total_tickets || 1));
                  const percentage = ((cat.total_tickets || 0) / maxVal) * 100;
                  
                  return (
                    <div key={cat.category || idx} className="space-y-2 group">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-foreground group-hover:text-primary transition-colors">{cat.category || 'Other'}</span>
                        <span className="text-muted-foreground font-mono">{cat.total_tickets || 0}</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]" 
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-10 text-xs text-muted-foreground">No categories routed yet.</div>
              )}
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t border-border/50 flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">Categorization accuracy: <span className="text-foreground font-bold">92.4%</span></span>
            <Link to="/analytics" className="text-primary font-bold hover:underline flex items-center gap-1">
              Deep dive analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Priority breakdown gauge */}
        <div className="p-6 rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between animate-slide-up delay-500">
          <div>
            <h3 className="font-bold text-foreground mb-1">Queue Health</h3>
            <p className="text-xs text-muted-foreground font-medium mb-6">High priority cases currently in queue</p>
            
            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative w-40 h-40 flex items-center justify-center group">
                {/* SVG Circle Gauge */}
                <svg className="w-full h-full transform -rotate-90 drop-shadow-md" viewBox="0 0 100 100">
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="42" 
                    className="stroke-muted fill-none" 
                    strokeWidth="8"
                  />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="42" 
                    className="stroke-primary fill-none transition-all duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]" 
                    strokeWidth="8"
                    strokeDasharray={263.89}
                    strokeDashoffset={263.89 - (263.89 * ((summary?.high_risk_tickets ?? 0) / (summary?.total_tickets || 1)))}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-black text-foreground font-mono tracking-tighter group-hover:scale-110 transition-transform">
                    {summary?.high_risk_tickets ?? 0}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mt-1">
                    Critical
                  </span>
                </div>
              </div>
            </div>
            
            <div className="space-y-3 mt-6">
              <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-muted-foreground">Active SLA Breaches</span>
                <span className="font-bold text-destructive font-mono">{summary?.sla_breaches ?? 0}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-muted-foreground">High Risk Proportion</span>
                <span className="font-bold text-foreground font-mono">
                  {summary?.total_tickets ? `${((summary.high_risk_tickets / summary.total_tickets) * 100).toFixed(0)}%` : '0%'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="border-t border-border/50 mt-6 pt-4 text-xs font-medium text-center text-muted-foreground">
            <span className="relative inline-flex h-2 w-2 mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Realtime SLA monitoring active
          </div>
        </div>
      </div>

      {/* Recent Tickets Table */}
      <div className="p-6 rounded-xl border border-border bg-card shadow-sm animate-slide-up delay-600">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-foreground">Recent Active Tickets</h3>
            <p className="text-xs text-muted-foreground font-medium mt-1">Latest tickets requiring manual validation or routing</p>
          </div>
          <Link 
            to="/tickets" 
            className="text-sm font-bold text-primary hover:underline flex items-center gap-1 px-3 py-1.5 bg-primary/10 rounded-md"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs font-bold text-muted-foreground uppercase tracking-wider">
                <th className="pb-3 px-4">ID</th>
                <th className="pb-3 px-4">Issue</th>
                <th className="pb-3 px-4">Priority</th>
                <th className="pb-3 px-4">Status</th>
                <th className="pb-3 px-4">SLA Risk</th>
                <th className="pb-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {recentTickets.length > 0 ? (
                recentTickets.map((t) => (
                  <tr key={t.id} className="border-b border-border/40 hover:bg-muted/50 transition-colors group">
                    <td className="py-4 px-4 font-mono text-xs font-bold text-foreground">
                      {t.ticket_id}
                    </td>
                    <td className="py-4 px-4 max-w-[200px] truncate text-foreground font-medium">
                      {t.ticket_text}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center">
                        <span className={`w-2 h-2 rounded-full mr-2 ${
                          t.priority === 'Critical' ? 'bg-destructive' :
                          t.priority === 'High' ? 'bg-amber-500' :
                          t.priority === 'Medium' ? 'bg-primary' : 'bg-muted-foreground'
                        }`} />
                        <span className="font-semibold text-foreground text-xs">{t.priority}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                        t.status === 'Closed' || t.status === 'Resolved'
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                          : t.status === 'In Progress'
                          ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                          : 'bg-primary/10 text-primary border-primary/20'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {t.sla_breached ? (
                        <span className="text-xs font-bold text-destructive flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Breached
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          On-Time
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <Link 
                        to={`/tickets/${t.ticket_id}`}
                        className="text-xs font-bold text-primary hover:text-primary/80 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Inspect Route
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground text-sm font-medium">
                    No tickets found. Seed the database to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
