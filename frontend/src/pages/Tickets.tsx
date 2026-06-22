import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Ticket } from '../types';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  ChevronLeft, 
  ChevronRight, 
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  X,
  Mail
} from 'lucide-react';

export default function Tickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination & Filtering
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newTicketText, setNewTicketText] = useState('');
  const [newPriority, setNewPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
  const [newCustomerType, setNewCustomerType] = useState<'Free' | 'Standard' | 'Premium' | 'Enterprise'>('Standard');
  const [newEmail, setNewEmail] = useState('');
  
  // Prediction result overlay inside drawer after submit
  const [createdTicketResult, setCreatedTicketResult] = useState<Ticket | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getTickets({
        page,
        page_size: 10,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
      });
      setTickets(res.tickets);
      setTotalPages(res.total_pages);
    } catch (err: any) {
      console.error(err);
      setError('Could not load tickets directory. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [page, statusFilter, priorityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Front-end filter fallback for search
    fetchTickets();
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketText.trim()) return;

    try {
      setSubmitting(true);
      setError(null);
      const result = await api.createTicket({
        ticket_text: newTicketText,
        priority: newPriority,
        customer_type: newCustomerType,
        customer_email: newEmail || undefined,
      });
      
      setCreatedTicketResult(result);
      // Refresh tickets list
      fetchTickets();
      // Reset form fields
      setNewTicketText('');
      setNewEmail('');
    } catch (err: any) {
      console.error(err);
      setError('Failed to create ticket. Review validation requirements (text length > 10).');
    } finally {
      setSubmitting(false);
    }
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setTimeout(() => setCreatedTicketResult(null), 300); // wait for animation
  };

  // Debounced search / client filtering
  const filteredTickets = tickets.filter(t => 
    t.ticket_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.ticket_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in relative">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
            Tickets Directory
          </h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">
            Browse, search, and edit active triage routes.
          </p>
        </div>
        <button
          onClick={() => setDrawerOpen(true)}
          className="group flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-semibold transition-all self-start sm:self-auto shadow-sm hover:shadow-md hover:shadow-primary/20"
        >
          <Plus className="w-4.5 h-4.5 group-hover:rotate-90 transition-transform" />
          Create Ticket
        </button>
      </div>

      {/* Toolbar filters */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-card p-4 rounded-xl border border-border shadow-sm">
        
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative group">
          <Search className="w-4.5 h-4.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="Search tickets by text or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-muted/50 hover:bg-muted border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background transition-all"
          />
        </form>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-bold uppercase tracking-wider">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </div>

          {/* Status filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="appearance-none pl-3 pr-8 py-2 bg-muted/50 hover:bg-muted border border-border rounded-lg text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer transition-colors"
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground">
              <ChevronRight className="w-3 h-3 rotate-90" />
            </div>
          </div>

          {/* Priority filter */}
          <div className="relative">
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="appearance-none pl-3 pr-8 py-2 bg-muted/50 hover:bg-muted border border-border rounded-lg text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer transition-colors"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground">
              <ChevronRight className="w-3 h-3 rotate-90" />
            </div>
          </div>

          {/* Clear Button */}
          {(statusFilter || priorityFilter || searchTerm) && (
            <button
              onClick={() => {
                setStatusFilter('');
                setPriorityFilter('');
                setSearchTerm('');
                setPage(1);
              }}
              className="text-xs text-muted-foreground hover:text-foreground font-bold hover:underline transition-colors px-2 py-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden relative">
        {loading ? (
          <div className="p-12 space-y-4">
            <div className="h-10 shimmer rounded w-full mx-auto" />
            <div className="h-10 shimmer rounded w-full mx-auto" />
            <div className="h-10 shimmer rounded w-full mx-auto" />
            <div className="h-10 shimmer rounded w-full mx-auto" />
            <div className="h-10 shimmer rounded w-full mx-auto" />
          </div>
        ) : error ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mb-2">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <span className="font-bold text-foreground">{error}</span>
            <button 
              onClick={fetchTickets}
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  <th className="py-4 px-6 w-32">ID</th>
                  <th className="py-4 px-6 w-1/3">Support Issue</th>
                  <th className="py-4 px-6">Tier</th>
                  <th className="py-4 px-6">Priority</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">ML Category</th>
                  <th className="py-4 px-6">SLA Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredTickets.length > 0 ? (
                  filteredTickets.map((t, idx) => (
                    <tr 
                      key={t.id} 
                      className={`border-b border-border/40 hover:bg-muted/50 transition-colors group animate-slide-up delay-${(idx % 10 + 1) * 100}`}
                    >
                      <td className="py-4 px-6 font-mono text-xs font-bold text-foreground">
                        {t.ticket_id}
                      </td>
                      <td className="py-4 px-6 max-w-[240px] truncate text-foreground font-medium">
                        {t.ticket_text}
                      </td>
                      <td className="py-4 px-6 font-semibold text-muted-foreground text-xs">
                        {t.customer_type}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center">
                          <span className={`w-1.5 h-4 rounded-sm mr-2 ${
                            t.priority === 'Critical' ? 'bg-destructive' :
                            t.priority === 'High' ? 'bg-amber-500' :
                            t.priority === 'Medium' ? 'bg-primary' : 'bg-muted-foreground'
                          }`} />
                          <span className="font-bold text-foreground text-xs">{t.priority}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          t.status === 'Resolved' || t.status === 'Closed'
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            : t.status === 'In Progress'
                            ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                            : 'bg-primary/10 text-primary border-primary/20'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-muted-foreground font-medium text-xs">
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 opacity-70" />
                          {t.category || 'Auto-Routing...'}
                        </span>
                      </td>
                      <td className="py-4 px-6">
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
                      <td className="py-4 px-6 text-right">
                        <Link
                          to={`/tickets/${t.ticket_id}`}
                          className="text-xs font-bold text-primary hover:text-primary/80 opacity-0 group-hover:opacity-100 transition-opacity flex justify-end items-center gap-1"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-muted-foreground font-medium text-sm">
                      No tickets matching the current criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        <div className="p-4 border-t border-border flex items-center justify-between bg-muted/10">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Page <span className="text-foreground">{page}</span> of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 border border-border bg-card text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 border border-border bg-card text-foreground hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Triage Panel (Create Ticket) - Backdrop */}
      {drawerOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity animate-fade-in"
          onClick={closeDrawer}
        />
      )}

      {/* Slide-over Triage Panel */}
      <div className={`fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col transform transition-transform duration-500 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${
        drawerOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        {/* Drawer Header */}
        <div className="h-16 px-6 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <h3 className="font-bold text-foreground">Create Support Ticket</h3>
          </div>
          <button onClick={closeDrawer} className="p-2 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
          {!createdTicketResult ? (
            <form onSubmit={handleCreateTicket} className="space-y-6 animate-fade-in">
              
              {/* Ticket Text */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Support Issue Description *
                </label>
                <textarea
                  required
                  placeholder="Paste details of the customer issue (min 10 characters)..."
                  value={newTicketText}
                  onChange={(e) => setNewTicketText(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background transition-all resize-none shadow-sm"
                />
              </div>

              {/* Priority Toggle */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Priority level *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewPriority(p as any)}
                      className={`py-2 text-xs font-bold rounded-lg border text-center transition-all ${
                        newPriority === p
                          ? 'bg-foreground text-background border-foreground shadow-md scale-105'
                          : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer tier */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Customer Subscription Tier *
                </label>
                <div className="relative">
                  <select
                    value={newCustomerType}
                    onChange={(e) => setNewCustomerType(e.target.value as any)}
                    className="appearance-none w-full px-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer transition-colors shadow-sm"
                  >
                    <option value="Free">Free Tier</option>
                    <option value="Standard">Standard Tier</option>
                    <option value="Premium">Premium Tier</option>
                    <option value="Enterprise">Enterprise (Highest Priority)</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                    <ChevronRight className="w-4 h-4 rotate-90" />
                  </div>
                </div>
              </div>

              {/* Customer Email */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Customer Contact Email
                </label>
                <div className="relative group">
                  <Mail className="w-4.5 h-4.5 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-primary transition-colors" />
                  <input
                    type="email"
                    placeholder="user@example.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background transition-all shadow-sm"
                  />
                </div>
              </div>

              {/* Submit */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={submitting || newTicketText.length < 10}
                  className="w-full py-3.5 bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground text-sm font-bold rounded-xl shadow-md hover:shadow-primary/20 transition-all flex items-center justify-center gap-2 group"
                >
                  {submitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Auto-Routing Triage...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 group-hover:scale-110 transition-transform" />
                      <span>Submit & Run Auto-Triage</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          ) : (
            
            /* Triage classification details popup after submit */
            <div className="space-y-6 animate-scale-in origin-top">
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col items-center text-center gap-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-foreground text-lg">Auto-Routing Successful</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Ticket <span className="font-mono font-bold text-foreground">{createdTicketResult.ticket_id}</span> has been processed.
                  </p>
                </div>
              </div>

              {/* Prediction details grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Classified Category</span>
                  <div className="text-sm font-bold text-foreground mt-1 truncate">
                    {createdTicketResult.category || 'Other'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-primary">Assigned Team</span>
                  <div className="text-sm font-bold text-primary mt-1 truncate">
                    {createdTicketResult.assigned_team || 'General Support'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Est. Resolution Time</span>
                  <div className="text-sm font-bold text-foreground mt-1 font-mono">
                    {createdTicketResult.resolution_hours ? `${createdTicketResult.resolution_hours.toFixed(1)}h` : '12.0h'}
                  </div>
                </div>

                <div className={`p-4 rounded-xl border shadow-sm ${createdTicketResult.sla_breached ? 'bg-destructive/10 border-destructive/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">SLA Breach Prob</span>
                  <div className={`text-sm font-bold mt-1 ${createdTicketResult.sla_breached ? 'text-destructive' : 'text-emerald-500'}`}>
                    {createdTicketResult.sla_breached ? 'High Risk' : 'Low Risk'}
                  </div>
                </div>
              </div>

              <div className="space-y-2 p-4 rounded-xl bg-muted/30 border border-border">
                <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Raw Ticket Text</span>
                <p className="text-xs text-foreground leading-relaxed font-mono truncate whitespace-pre-wrap max-h-24 overflow-hidden">
                  {createdTicketResult.ticket_text}
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Link
                  to={`/tickets/${createdTicketResult.ticket_id}`}
                  onClick={closeDrawer}
                  className="flex-1 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl text-sm font-bold text-center transition-all shadow-sm"
                >
                  Edit Routing
                </Link>
                <button
                  onClick={closeDrawer}
                  className="flex-1 py-3 border border-border bg-card hover:bg-muted text-foreground rounded-xl text-sm font-bold transition-all shadow-sm"
                >
                  Done
                </button>
              </div>

            </div>
          )}
        </div>
      </div>

    </div>
  );
}
