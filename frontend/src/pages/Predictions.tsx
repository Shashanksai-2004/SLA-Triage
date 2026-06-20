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
  HelpCircle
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

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          ML Triage Sandbox
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Perform live testing and validation on the classification neural networks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        
        {/* Left Column: Form (3/5) */}
        <form 
          onSubmit={handlePredict}
          className="lg:col-span-3 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <Cpu className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Model Parameter Input</h3>
          </div>

          {/* Ticket Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Mock Support Ticket Text *
            </label>
            <textarea
              required
              placeholder="Paste ticket contents here. Write details about timeouts, database lag, billing errors, or authentication tokens..."
              value={ticketText}
              onChange={(e) => setTicketText(e.target.value)}
              rows={8}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Priority */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Priority Tier
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            {/* Customer Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Customer Plan
              </label>
              <select
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500"
              >
                <option value="Free">Free</option>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium</option>
                <option value="Enterprise">Enterprise</option>
              </select>
            </div>
          </div>

          {/* Optional Category Override */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              Category Override (Optional)
              <span title="Input a specific category to skip model category prediction.">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </label>
            <input
              type="text"
              placeholder="e.g. Database, billing, UI/UX"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-500 text-xs font-semibold rounded-lg">
              {error}
            </div>
          )}

          {/* Predict button */}
          <button
            type="submit"
            disabled={loading || ticketText.length < 5}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Running Classifier Inference...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4.5 h-4.5" />
                <span>Execute Prediction Triage</span>
              </>
            )}
          </button>
        </form>

        {/* Right Column: Prediction Results Widget (2/5) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main Results Panel */}
          <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col items-stretch min-h-[420px]">
            <h3 className="font-bold text-slate-900 dark:text-white text-base border-b border-slate-100 dark:border-slate-800 pb-4">
              Realtime Classifier Results
            </h3>

            {result ? (
              <div className="flex-1 flex flex-col justify-between py-2 space-y-6">
                
                {/* Circular Risk Gauge */}
                <div className="flex flex-col items-center justify-center text-center">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        className="stroke-slate-100 dark:stroke-slate-800 fill-none"
                        strokeWidth="8"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="50"
                        className={`fill-none transition-all duration-750 stroke-indigo-650`}
                        strokeWidth="8"
                        strokeDasharray={2 * Math.PI * 50}
                        strokeDashoffset={strokeDashoffset(result.sla_breach_probability)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-2xl font-black text-slate-900 dark:text-white">
                        {Math.round(result.sla_breach_probability * 100)}%
                      </span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        Breach Risk
                      </span>
                    </div>
                  </div>
                  
                  <span className={`px-2.5 py-0.5 mt-3 rounded-full text-xs font-bold ${
                    result.risk_level === 'Critical'
                      ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-500 border border-rose-100 dark:border-rose-900/20'
                      : result.risk_level === 'High'
                      ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-500 border border-amber-100 dark:border-amber-900/20'
                      : result.risk_level === 'Medium'
                      ? 'bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500 border border-indigo-100 dark:border-indigo-900/20'
                      : 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 border border-emerald-100 dark:border-emerald-900/20'
                  }`}>
                    {result.risk_level} Risk Level
                  </span>
                </div>

                {/* Specific features metrics */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Predicted Category</span>
                    <div className="text-sm font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                      {result.predicted_category}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Auto-Assigned Team</span>
                    <div className="text-sm font-extrabold text-indigo-650 dark:text-indigo-400 mt-0.5">
                      {result.recommended_team}
                    </div>
                  </div>
                </div>

                {/* Resolution Time progress bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Predicted Resolution Time
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {result.predicted_resolution_hours.toFixed(1)} hours
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden">
                    {/* Limit resolution time visually to 48h max for progress bar */}
                    <div 
                      className="h-full bg-indigo-600 rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, (result.predicted_resolution_hours / 48) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>0h</span>
                    <span>24h (SLA limit)</span>
                    <span>48h+</span>
                  </div>
                </div>

                {/* Latency info */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Model: RandomForest v{result.model_version}</span>
                  <span>Latency: {result.processing_time_ms ? `${result.processing_time_ms.toFixed(1)}ms` : 'N/A'}</span>
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-650 space-y-3">
                <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center">
                  <Gauge className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-700 dark:text-slate-350">Awaiting parameter submission</h4>
                  <p className="text-xs text-slate-500 max-w-[240px] mt-1 mx-auto">
                    Fill in mock details on the left and click "Execute Prediction Triage" to run neural evaluation.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Model information details widget */}
          <div className="bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Workflow className="w-4 h-4 text-slate-400" />
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">Automated Routing Pipeline</h4>
            </div>
            
            <div className="space-y-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <p>
                The backend employs a multi-model pipeline:
              </p>
              <ul className="list-disc pl-4 space-y-1.5">
                <li>
                  <span className="font-bold text-slate-700 dark:text-slate-350">TF-IDF Classifier</span> classifies issue descriptions into categories (Authentication, Database, Billing, etc.).
                </li>
                <li>
                  <span className="font-bold text-slate-700 dark:text-slate-350">XGBoost Regressor</span> estimates predicted resolution hours based on customer level, priority, and text length.
                </li>
                <li>
                  <span className="font-bold text-slate-700 dark:text-slate-350">SLA Breach Probabilistic model</span> returns the mathematical likelihood of SLA breach.
                </li>
              </ul>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
