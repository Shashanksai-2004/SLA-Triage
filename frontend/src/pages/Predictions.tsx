import { useState } from 'react';
import { api } from '../lib/api';
import type { PredictResponse } from '../types';
import { 
  Cpu, 
  Sparkles, 
  Clock, 
  RefreshCw,
  Gauge,
  Workflow,
  HelpCircle,
  Activity,
  AlertTriangle,
  ChevronRight
} from 'lucide-react';

export default function Predictions() {
  // Input fields
  const [ticketText, setTicketText] = useState('');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');
  const [customerType, setCustomerType] = useState<'Free' | 'Standard' | 'Premium' | 'Enterprise'>('Standard');
  const [category, setCategory] = useState('');
  
  // App state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketText.trim()) return;

    try {
      setLoading(true);
      setError(null);
      
      const payload = {
        ticket_text: ticketText,
        priority,
        customer_type: customerType,
        category: category || undefined
      };
      
      const res = await api.predict(payload);
      setResult(res);
    } catch (err: any) {
      console.error(err);
      setError('ML inference query failed. Please check backend connection and model availability.');
    } finally {
      setLoading(false);
    }
  };

  // Helper for Circular gauge stroke calculation
  const strokeDashoffset = (prob: number) => {
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    return circumference - (prob * circumference);
  };

  // Helper for risk color
  const getRiskColor = (prob: number) => {
    if (prob > 0.7) return 'stroke-destructive text-destructive';
    if (prob > 0.3) return 'stroke-amber-500 text-amber-500';
    return 'stroke-emerald-500 text-emerald-500';
  };
  
  const getRiskBg = (prob: number) => {
    if (prob > 0.7) return 'bg-destructive/10 border-destructive/20 text-destructive';
    if (prob > 0.3) return 'bg-amber-500/10 border-amber-500/20 text-amber-500';
    return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
          ML Triage Sandbox
        </h1>
        <p className="text-muted-foreground mt-1 text-sm font-medium">
          Perform live testing and validation on the classification neural networks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        
        {/* Left Column: Form (3/5) */}
        <form 
          onSubmit={handlePredict}
          className="lg:col-span-3 bg-card rounded-xl border border-border p-8 shadow-sm space-y-6 animate-slide-up"
        >
          <div className="flex items-center gap-3 border-b border-border pb-4">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-lg">Model Parameter Input</h3>
              <p className="text-xs font-medium text-muted-foreground">Configure input features for neural evaluation</p>
            </div>
          </div>

          {/* Ticket Description */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Mock Support Ticket Text *
            </label>
            <textarea
              required
              placeholder="Paste ticket contents here. Write details about timeouts, database lag, billing errors, or authentication tokens..."
              value={ticketText}
              onChange={(e) => setTicketText(e.target.value)}
              rows={8}
              className="w-full px-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background transition-all resize-none shadow-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Priority */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Priority Tier
              </label>
              <div className="relative">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="appearance-none w-full px-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer transition-colors shadow-sm"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
            </div>

            {/* Customer Type */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Customer Plan
              </label>
              <div className="relative">
                <select
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as any)}
                  className="appearance-none w-full px-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer transition-colors shadow-sm"
                >
                  <option value="Free">Free</option>
                  <option value="Standard">Standard</option>
                  <option value="Premium">Premium</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-muted-foreground">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
            </div>
          </div>

          {/* Optional Category Override */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              Category Override (Optional)
              <div className="relative group cursor-help">
                <HelpCircle className="w-3.5 h-3.5 text-muted-foreground" />
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-48 bg-foreground text-background text-xs rounded-lg p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-lg text-center z-10">
                  Input a specific category to skip TF-IDF classification step.
                </div>
              </div>
            </label>
            <input
              type="text"
              placeholder="e.g. Database, billing, UI/UX"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 bg-muted/30 hover:bg-muted/50 border border-border rounded-xl text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:bg-background transition-all shadow-sm"
            />
          </div>

          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm font-bold rounded-xl flex items-center gap-2 animate-scale-in">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              {error}
            </div>
          )}

          {/* Predict button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={loading || ticketText.length < 5}
              className="w-full py-4 bg-primary hover:bg-primary/90 disabled:opacity-50 text-primary-foreground font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all group overflow-hidden relative"
            >
              <div className="absolute inset-0 w-full h-full bg-white/20 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] pointer-events-none"></div>
              {loading ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Running Neural Inference...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  <span>Execute Prediction Triage</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Column: Prediction Results Widget (2/5) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main Results Panel */}
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm flex flex-col items-stretch min-h-[500px] animate-slide-up delay-100 relative overflow-hidden">
            
            <div className="flex items-center gap-2.5 border-b border-border pb-4 relative z-10">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <Activity className="w-4.5 h-4.5 text-foreground" />
              </div>
              <h3 className="font-bold text-foreground text-lg">Realtime Classifier Results</h3>
            </div>

            {result ? (
              <div className="flex-1 flex flex-col py-4 space-y-8 animate-fade-in relative z-10">
                
                {/* Circular Risk Gauge */}
                <div className="flex flex-col items-center justify-center text-center">
                  <div className="relative w-40 h-40 flex items-center justify-center group">
                    <svg className="w-full h-full transform -rotate-90 drop-shadow-md" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        className="stroke-muted fill-none"
                        strokeWidth="8"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        className={`fill-none transition-all duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${getRiskColor(result.sla_breach_probability).split(' ')[0]}`}
                        strokeWidth="8"
                        strokeDasharray={2 * Math.PI * 50}
                        strokeDashoffset={strokeDashoffset(result.sla_breach_probability)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className={`text-4xl font-black font-mono tracking-tighter ${getRiskColor(result.sla_breach_probability).split(' ')[1]}`}>
                        {Math.round(result.sla_breach_probability * 100)}%
                      </span>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
                        Breach Risk
                      </span>
                    </div>
                  </div>
                  
                  <div className={`mt-4 px-4 py-1.5 rounded-full text-xs font-bold border shadow-sm ${getRiskBg(result.sla_breach_probability)}`}>
                    {result.risk_level} Risk Level
                  </div>
                </div>

                {/* Specific features metrics */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted/30 border border-border rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Predicted Category</span>
                    <div className="text-base font-black text-foreground mt-1 truncate" title={result.predicted_category}>
                      {result.predicted_category}
                    </div>
                  </div>

                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-primary">Auto-Assigned Team</span>
                    <div className="text-base font-black text-primary mt-1 truncate" title={result.recommended_team}>
                      {result.recommended_team}
                    </div>
                  </div>
                </div>

                {/* Resolution Time progress bar */}
                <div className="space-y-3 p-5 rounded-xl border border-border bg-card shadow-sm">
                  <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      Est. Resolution Time
                    </span>
                    <span className="font-black text-foreground font-mono text-sm">
                      {result.predicted_resolution_hours.toFixed(1)}h
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden shadow-inner">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] ${
                        result.predicted_resolution_hours > 24 ? 'bg-destructive' : 
                        result.predicted_resolution_hours > 12 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`} 
                      style={{ width: `${Math.min(100, (result.predicted_resolution_hours / 48) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-bold text-muted-foreground">
                    <span>0h</span>
                    <span>24h (SLA limit)</span>
                    <span>48h+</span>
                  </div>
                </div>

                {/* Latency info */}
                <div className="mt-auto pt-4 border-t border-border/50 flex flex-wrap items-center justify-between text-xs font-medium text-muted-foreground gap-y-2">
                  <span className="flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    Model: RF v{result.model_version}
                  </span>
                  <span className="bg-muted px-2 py-1 rounded-md">
                    Latency: <span className="font-mono text-foreground font-bold">{result.processing_time_ms ? `${result.processing_time_ms.toFixed(1)}ms` : 'N/A'}</span>
                  </span>
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4 animate-fade-in relative z-10">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center shadow-inner border border-border/50 relative">
                  <div className="absolute inset-0 rounded-full border-2 border-dashed border-muted-foreground/30 animate-[spin_10s_linear_infinite]"></div>
                  <Gauge className="w-8 h-8 text-muted-foreground opacity-50" />
                </div>
                <div>
                  <h4 className="font-bold text-base text-foreground">Awaiting Parameter Input</h4>
                  <p className="text-sm font-medium text-muted-foreground max-w-[260px] mt-2 mx-auto leading-relaxed">
                    Configure mock details on the left and click execute to trigger neural evaluation.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Model information details widget */}
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm animate-slide-up delay-200">
            <div className="flex items-center gap-2.5 border-b border-border pb-4 mb-4">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <Workflow className="w-4 h-4 text-foreground" />
              </div>
              <h4 className="font-bold text-foreground text-sm">Automated Routing Pipeline</h4>
            </div>
            
            <div className="space-y-4 text-sm font-medium text-muted-foreground leading-relaxed">
              <p>
                The backend employs a multi-model pipeline tailored for enterprise-scale triage:
              </p>
              <ul className="space-y-3">
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0"></div>
                  <div>
                    <span className="font-bold text-foreground">TF-IDF Classifier:</span> Categorizes unstructured issue descriptions via NLP tokenization.
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0"></div>
                  <div>
                    <span className="font-bold text-foreground">XGBoost Regressor:</span> Estimates predicted resolution hours based on historical operational metrics.
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-destructive mt-2 shrink-0"></div>
                  <div>
                    <span className="font-bold text-foreground">SLA Breach Probabilistic model:</span> Calculates the mathematical likelihood of SLA non-compliance.
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
