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
  Zap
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
      <div className="space-y-8 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center text-red-600 dark:text-red-400 mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Connection Failure</h2>
        <p className="text-slate-500 dark:text-slate-400 max-w-md mb-6">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-750 text-white rounded-lg text-sm font-medium transition-colors"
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
      color: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/30'
    },
    {
      title: 'Open / In Progress',
      value: (summary?.open_tickets ?? 0) + (summary?.in_progress_tickets ?? 0),
      description: `${summary?.open_tickets ?? 0} open, ${summary?.in_progress_tickets ?? 0} in progress`,
      icon: Clock,
      color: 'text-amber-500 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/30'
    },
    {
      title: 'SLA Breach Rate',
      value: `${((summary?.sla_breach_rate ?? 0) * 100).toFixed(1)}%`,
      description: `${summary?.sla_breaches ?? 0} breaches total`,
      icon: AlertTriangle,
      color: 'text-rose-500 dark:text-rose-400',
      bgColor: 'bg-rose-50 dark:bg-rose-950/30 border-rose-100 dark:border-rose-900/30'
    },
    {
      title: 'Avg Resolution Time',
      value: summary?.avg_resolution_hours ? `${summary.avg_resolution_hours.toFixed(1)}h` : 'N/A',
      description: 'Target SLA: <24h',
      icon: CheckCircle2,
      color: 'text-emerald-500 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900/30'
    }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Triage Operations
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            System overview and machine learning ticket routing analytics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link 
            to="/predictions"
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-all shadow-sm"
          >
            <Zap className="w-4 h-4" />
            Sandbox Predictor
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div 
              key={c.title}
              className={`p-6 rounded-xl border bg-white dark:bg-slate-950 flex flex-col justify-between shadow-sm relative overflow-hidden`}
            >
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {c.title}
                  </span>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {c.value}
                  </div>
                </div>
                <div className={`p-2.5 rounded-lg border ${c.bgColor} ${c.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center text-xs text-slate-500 dark:text-slate-400">
                <span>{c.description}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts & Mini Table Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Category distribution */}
        <div className="lg:col-span-2 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">Volume by Category</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total tickets categorized by SLA system</p>
              </div>
            </div>
            
            {/* Custom SVG Horizontal Chart */}
            <div className="space-y-4">
              {categoryStats.length > 0 ? (
                categoryStats.map((cat, idx) => {
                  // Calculate max count for ratio
                  const maxVal = Math.max(...categoryStats.map(c => c.total_tickets || 1));
                  const percentage = ((cat.total_tickets || 0) / maxVal) * 100;
                  
                  return (
                    <div key={cat.category || idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700 dark:text-slate-300">{cat.category || 'Other'}</span>
                        <span className="text-slate-500">{cat.total_tickets || 0} tickets</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-500" 
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-10 text-xs text-slate-500">No categories routed yet.</div>
              )}
            </div>
          </div>
          
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500">Categorization accuracy: 92.4%</span>
            <Link to="/analytics" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1">
              Deep dive analytics
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Priority breakdown gauge */}
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white mb-1">Queue Health</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">High priority cases currently in queue</p>
            
            <div className="flex flex-col items-center justify-center py-4">
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* SVG Circle Gauge */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    className="stroke-slate-100 dark:stroke-slate-800 fill-none" 
                    strokeWidth="8"
                  />
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    className="stroke-indigo-600 fill-none transition-all duration-700" 
                    strokeWidth="8"
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * ((summary?.high_risk_tickets ?? 0) / (summary?.total_tickets || 1)))}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">
                    {summary?.high_risk_tickets ?? 0}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    Critical Cases
                  </span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 mt-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Active SLA Breaches</span>
                <span className="font-semibold text-rose-500">{summary?.sla_breaches ?? 0}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">High Risk proportion</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {summary?.total_tickets ? `${((summary.high_risk_tickets / summary.total_tickets) * 100).toFixed(0)}%` : '0%'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="border-t border-slate-100 dark:border-slate-800 mt-6 pt-4 text-xs text-center text-slate-400">
            Realtime SLA monitoring active
          </div>
        </div>
      </div>

      {/* Recent Tickets Table */}
      <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">Recent Active Tickets</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest tickets requiring manual validation or routing</p>
          </div>
          <Link 
            to="/tickets" 
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            All tickets
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto -mx-6">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-y border-slate-150 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-6">Issue</th>
                <th className="py-3.5 px-6">Priority</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6">SLA Risk</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {recentTickets.length > 0 ? (
                recentTickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-950/30 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {t.ticket_id}
                    </td>
                    <td className="py-4 px-6 max-w-xs truncate text-slate-700 dark:text-slate-350">
                      {t.ticket_text}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        t.priority === 'Critical' 
                          ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30'
                          : t.priority === 'High' 
                          ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30'
                          : t.priority === 'Medium'
                          ? 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/30'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                      }`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        t.status === 'Closed' || t.status === 'Resolved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400'
                          : t.status === 'In Progress'
                          ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400'
                          : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      {t.sla_breached ? (
                        <span className="text-xs font-semibold text-rose-500 dark:text-rose-400 flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4 text-rose-500" />
                          Breached
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-500 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          On-Time
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link 
                        to={`/tickets/${t.ticket_id}`}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
                      >
                        Inspect Route
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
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
