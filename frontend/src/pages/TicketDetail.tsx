import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import type { Ticket } from '../types';
import { 
  ArrowLeft, 
  Sparkles, 
  ShieldAlert, 
  AlertTriangle,
  Clock, 
  Save, 
  Mail,
  User,
  History,
  FileText,
  Activity,
  CheckCircle2
} from 'lucide-react';

export default function TicketDetail() {
  const { ticket_id } = useParams<{ ticket_id: string }>();
  const navigate = useNavigate();
  
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Edit Form Fields
  const [status, setStatus] = useState<string>('');
  const [assignedTeam, setAssignedTeam] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [resHours, setResHours] = useState<number>(0);
  const [updating, setUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchTicketDetails = async () => {
    if (!ticket_id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await api.getTicket(ticket_id);
      setTicket(res);
      
      // Initialize edit fields
      setStatus(res.status);
      setAssignedTeam(res.assigned_team || '');
      setCategory(res.category || '');
      setResHours(res.resolution_hours || 0);
    } catch (err: any) {
      console.error(err);
      setError(`Failed to retrieve ticket details for ${ticket_id}.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketDetails();
  }, [ticket_id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket_id) return;
    
    try {
      setUpdating(true);
      setSuccessMsg('');
      
      const updates = {
        status,
        assigned_team: assignedTeam || undefined,
        category: category || undefined,
        resolution_hours: status === 'Resolved' || status === 'Closed' ? resHours : undefined
      };
      
      const updated = await api.updateTicket(ticket_id, updates);
      setTicket(updated);
      setSuccessMsg('Ticket routing parameters updated successfully.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err: any) {
      console.error(err);
      setError('Could not update ticket. Check your values.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 shimmer rounded w-1/4" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 shimmer rounded-xl" />
            <div className="h-48 shimmer rounded-xl" />
          </div>
          <div className="h-96 shimmer rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="p-12 text-center max-w-lg mx-auto flex flex-col items-center bg-card rounded-xl border border-border animate-scale-in shadow-sm">
        <div className="w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-6 shadow-sm">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-black text-foreground mb-2">Error Loading Ticket</h3>
        <p className="text-muted-foreground mb-8 font-medium">{error || 'Ticket not found in the database.'}</p>
        <Link to="/tickets" className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg text-sm font-bold shadow-sm transition-colors">
          Back to Directory
        </Link>
      </div>
    );
  }

  const isClosed = ticket.status === 'Closed' || ticket.status === 'Resolved';

  return (
    <div className="space-y-6 animate-fade-in relative">
      
      {/* Navigation & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/tickets')}
            className="p-2.5 border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-all shadow-sm group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-black text-muted-foreground text-xs tracking-wider">
                {ticket.ticket_id}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-sm ${
                ticket.sla_breached 
                  ? 'bg-destructive/10 text-destructive border border-destructive/20' 
                  : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
              }`}>
                {ticket.sla_breached ? 'SLA BREACHED' : 'SLA SAFE'}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground mt-1 tracking-tight">
              Triage Review Panel
            </h1>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Detail card & Prediction overview */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Ticket detail card */}
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm space-y-6 animate-slide-up delay-100">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                  <FileText className="w-4 h-4 text-foreground" />
                </div>
                <h3 className="font-bold text-foreground text-lg">Customer Support Case</h3>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium bg-muted/50 px-3 py-1.5 rounded-lg border border-border/50">
                <Clock className="w-3.5 h-3.5" />
                <span>{new Date(ticket.created_at).toLocaleString()}</span>
              </div>
            </div>

            {/* Support ticket text */}
            <div className="p-5 rounded-xl bg-muted/30 border border-border/50 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-primary/40 rounded-l-xl"></div>
              <p className="text-sm font-mono text-foreground leading-relaxed whitespace-pre-wrap">
                {ticket.ticket_text}
              </p>
            </div>

            {/* Customer parameters info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-sm hover:border-primary/30 transition-colors group">
                <span className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Customer Level</span>
                <div className="flex items-center gap-2 font-black text-foreground mt-2 text-sm">
                  <User className="w-4 h-4 text-primary opacity-70 group-hover:opacity-100 transition-opacity" />
                  {ticket.customer_type}
                </div>
              </div>

              <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-sm hover:border-primary/30 transition-colors group">
                <span className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Customer Email</span>
                <div className="flex items-center gap-2 font-black text-foreground mt-2 text-sm truncate">
                  <Mail className="w-4 h-4 text-primary opacity-70 group-hover:opacity-100 transition-opacity" />
                  {ticket.customer_email || 'Not provided'}
                </div>
              </div>

              <div className="flex flex-col p-4 rounded-xl border border-border bg-card shadow-sm hover:border-primary/30 transition-colors group">
                <span className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Priority Input</span>
                <div className="flex items-center gap-2 font-black text-foreground mt-2 text-sm">
                  <ShieldAlert className="w-4 h-4 text-primary opacity-70 group-hover:opacity-100 transition-opacity" />
                  {ticket.priority}
                </div>
              </div>
            </div>
          </div>

          {/* Machine Learning auto-routing outputs */}
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm space-y-6 animate-slide-up delay-200 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <Sparkles className="w-48 h-48 text-primary" />
            </div>
            
            <div className="flex items-center gap-2.5 border-b border-border pb-4 relative z-10">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-4.5 h-4.5 text-primary" />
              </div>
              <h3 className="font-bold text-foreground text-lg">Auto-Router Machine Classification</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
              <div className="p-5 rounded-xl bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Classified Category</span>
                <div className="text-xl font-black text-foreground mt-1.5 tracking-tight">
                  {ticket.category || 'Other'}
                </div>
              </div>

              <div className="p-5 rounded-xl bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Recommended Team</span>
                <div className="text-xl font-black text-foreground mt-1.5 tracking-tight">
                  {ticket.assigned_team || 'General Support'}
                </div>
              </div>

              <div className="p-5 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors shadow-sm">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Est. Resolution Time</span>
                <div className="text-xl font-black text-foreground mt-1.5 font-mono">
                  {ticket.resolution_hours ? `${ticket.resolution_hours.toFixed(1)}h` : '12.0h'}
                </div>
              </div>

              <div className={`p-5 rounded-xl border shadow-sm transition-colors ${ticket.sla_breached ? 'bg-destructive/10 border-destructive/20 hover:bg-destructive/20' : 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20'}`}>
                <span className={`text-[10px] font-black uppercase tracking-widest ${ticket.sla_breached ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-500'}`}>SLA Violation Risk</span>
                <div className="text-xl font-black mt-1.5 flex items-center gap-2">
                  {ticket.sla_breached ? (
                    <>
                      <span className="text-destructive">Breached</span>
                      <AlertTriangle className="w-5 h-5 text-destructive" />
                    </>
                  ) : (
                    <>
                      <span className="text-emerald-600 dark:text-emerald-500">On Time</span>
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-500" />
                    </>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-3.5 bg-muted/50 border border-border rounded-lg text-xs font-medium text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 relative z-10">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-primary" />
                Model Classifier v1.0.0
              </span>
              <span className="w-1 h-1 rounded-full bg-border"></span>
              <span>Latency: <span className="font-mono text-foreground">14.2ms</span></span>
              <span className="w-1 h-1 rounded-full bg-border"></span>
              <span>Confidence: <span className="font-mono text-emerald-500">94.6%</span></span>
            </div>
          </div>
        </div>

        {/* Right Column: Update forms & routing controls */}
        <div className="space-y-6 animate-slide-up delay-300">
          
          {/* Triage Routing Settings Form */}
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-border pb-4 mb-6">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <Save className="w-4 h-4 text-foreground" />
              </div>
              <h3 className="font-bold text-foreground">Triage Routing Controls</h3>
            </div>

            {successMsg && (
              <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-500 rounded-xl text-xs font-bold animate-slide-up flex items-center gap-2 shadow-sm">
                <CheckCircle2 className="w-4 h-4" />
                {successMsg}
              </div>
            )}

            <form onSubmit={handleUpdate} className="space-y-5">
              
              {/* Status */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Ticket Lifecycle Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-2.5 bg-muted/30 hover:bg-muted border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors shadow-sm cursor-pointer"
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              {/* Assigned Team */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Target Router Team
                </label>
                <select
                  value={assignedTeam}
                  onChange={(e) => setAssignedTeam(e.target.value)}
                  className="w-full px-4 py-2.5 bg-muted/30 hover:bg-muted border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors shadow-sm cursor-pointer"
                >
                  <option value="Backend Team">Backend Team</option>
                  <option value="Infrastructure Team">Infrastructure Team</option>
                  <option value="Security Team">Security Team</option>
                  <option value="Finance Team">Finance Team</option>
                  <option value="Frontend Team">Frontend Team</option>
                  <option value="DevOps Team">DevOps Team</option>
                  <option value="Data Engineering Team">Data Engineering Team</option>
                  <option value="General Support">General Support</option>
                </select>
              </div>

              {/* Category Override */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Override Category
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Override ML predicted category"
                  className="w-full px-4 py-2.5 bg-muted/30 hover:bg-muted border border-border rounded-xl text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all shadow-sm"
                />
              </div>

              {/* Resolution time (only if Resolved/Closed) */}
              {isClosed && (
                <div className="space-y-2 p-4 rounded-xl bg-card border border-primary/30 shadow-inner animate-scale-in origin-top">
                  <label className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Actual Resolution (hrs)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={resHours}
                    onChange={(e) => setResHours(parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-muted border border-border rounded-lg text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors"
                  />
                </div>
              )}

              {/* Submit Update button */}
              <button
                type="submit"
                disabled={updating}
                className="w-full py-3.5 mt-2 bg-foreground hover:bg-foreground/90 text-background rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
              >
                <Save className="w-4 h-4 group-hover:scale-110 transition-transform" />
                {updating ? 'Saving Changes...' : 'Save Triage Override'}
              </button>
            </form>
          </div>

          {/* Audit & Activity log timeline */}
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-border pb-4 mb-6">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <History className="w-4 h-4 text-foreground" />
              </div>
              <h3 className="font-bold text-foreground">Case Audit Logs</h3>
            </div>

            <div className="relative border-l-2 border-muted pl-5 ml-3 space-y-6">
              
              <div className="relative group">
                <div className="absolute -left-[27px] top-0.5 w-3.5 h-3.5 rounded-full bg-background border-2 border-primary shadow-[0_0_0_2px_rgba(79,70,229,0.2)] group-hover:scale-125 transition-transform" />
                <span className="font-bold text-foreground text-sm">Ticket Lifecycle Opened</span>
                <p className="text-xs font-medium text-muted-foreground mt-1 bg-muted/30 p-2.5 rounded-lg border border-border inline-block">
                  Logged in system database.
                </p>
              </div>

              <div className="relative group">
                <div className="absolute -left-[27px] top-0.5 w-3.5 h-3.5 rounded-full bg-background border-2 border-indigo-400 shadow-[0_0_0_2px_rgba(129,140,248,0.2)] group-hover:scale-125 transition-transform" />
                <span className="font-bold text-foreground text-sm">ML Auto-Triage inference executed</span>
                <div className="text-xs font-medium text-muted-foreground mt-1 bg-muted/30 p-2.5 rounded-lg border border-border inline-block space-y-1">
                  <div>Categorized: <span className="font-bold text-foreground">{ticket.category || 'Other'}</span></div>
                  <div>Route assigned: <span className="font-bold text-foreground">{ticket.assigned_team || 'General Support'}</span></div>
                </div>
              </div>

              {ticket.updated_at && (
                <div className="relative group animate-fade-in">
                  <div className="absolute -left-[27px] top-0.5 w-3.5 h-3.5 rounded-full bg-amber-500 shadow-[0_0_0_2px_rgba(245,158,11,0.2)] animate-pulse" />
                  <span className="font-bold text-foreground text-sm">Manual review updated</span>
                  <p className="text-xs font-medium text-muted-foreground mt-1 bg-amber-500/5 p-2.5 rounded-lg border border-amber-500/20 inline-block text-amber-600 dark:text-amber-500">
                    Updated: {new Date(ticket.updated_at).toLocaleString()}
                  </p>
                </div>
              )}
              
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
