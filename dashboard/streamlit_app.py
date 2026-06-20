"""
Streamlit Analytics Dashboard — Smart SLA & Ticket Triage System.
Multi-page dashboard with Executive Overview, Risk Monitor, Team Performance, and Trends.
"""

import os
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import requests
import streamlit as st

# ─── Configuration ────────────────────────────────────────────────────────────

BACKEND_URL = os.getenv("RENDER_BACKEND_URL", "http://localhost:8000")
API_BASE = f"{BACKEND_URL}/api/v1"

st.set_page_config(
    page_title="Smart Ticket Triage | Dashboard",
    page_icon="🎯",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ─── Custom CSS ───────────────────────────────────────────────────────────────

st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    
    html, body, [class*="css"] { font-family: 'Inter', sans-serif; }
    
    .main-header {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 2rem; border-radius: 12px; margin-bottom: 1.5rem;
        color: white; text-align: center;
    }
    .main-header h1 { font-size: 2rem; font-weight: 700; margin: 0; }
    .main-header p  { font-size: 1rem; opacity: 0.85; margin-top: 0.4rem; }

    .metric-card {
        background: linear-gradient(135deg, #1e1e2e, #2a2a3e);
        border: 1px solid rgba(102,126,234,0.3);
        border-radius: 12px; padding: 1.2rem 1.5rem;
        color: white; text-align: center;
    }
    .metric-card .val  { font-size: 2.2rem; font-weight: 700; color: #a78bfa; }
    .metric-card .lbl  { font-size: 0.85rem; color: #9ca3af; margin-top: 0.2rem; }
    .metric-card .delta { font-size: 0.8rem; margin-top: 0.3rem; }

    .risk-critical { color: #ef4444; font-weight: 700; }
    .risk-high     { color: #f97316; font-weight: 600; }
    .risk-medium   { color: #eab308; font-weight: 500; }
    .risk-low      { color: #22c55e; font-weight: 500; }

    .stTabs [data-baseweb="tab-list"] { gap: 8px; }
    .stTabs [data-baseweb="tab"] {
        background: rgba(102,126,234,0.1);
        border-radius: 8px; padding: 0.5rem 1rem;
        color: #a78bfa; border: none;
    }
    .stTabs [aria-selected="true"] {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
    }
    .stButton>button {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white; border: none; border-radius: 8px;
        padding: 0.5rem 1.5rem; font-weight: 600;
        transition: opacity 0.2s;
    }
    .stButton>button:hover { opacity: 0.85; }
</style>
""", unsafe_allow_html=True)

# ─── API Helpers ──────────────────────────────────────────────────────────────

@st.cache_data(ttl=60)
def fetch_summary() -> Optional[Dict]:
    try:
        r = requests.get(f"{API_BASE}/analytics/summary", timeout=10)
        return r.json() if r.status_code == 200 else None
    except Exception:
        return None

@st.cache_data(ttl=60)
def fetch_team_performance() -> List[Dict]:
    try:
        r = requests.get(f"{API_BASE}/analytics/team-performance", timeout=10)
        return r.json() if r.status_code == 200 else []
    except Exception:
        return []

@st.cache_data(ttl=60)
def fetch_category_stats() -> List[Dict]:
    try:
        r = requests.get(f"{API_BASE}/analytics/category-stats", timeout=10)
        return r.json() if r.status_code == 200 else []
    except Exception:
        return []

@st.cache_data(ttl=60)
def fetch_volume_trend(days: int = 30) -> List[Dict]:
    try:
        r = requests.get(f"{API_BASE}/analytics/volume-trend?days={days}", timeout=10)
        return r.json() if r.status_code == 200 else []
    except Exception:
        return []

@st.cache_data(ttl=60)
def fetch_priority_dist() -> List[Dict]:
    try:
        r = requests.get(f"{API_BASE}/analytics/priority-distribution", timeout=10)
        return r.json() if r.status_code == 200 else []
    except Exception:
        return []

@st.cache_data(ttl=60)
def fetch_hourly_volume() -> List[Dict]:
    try:
        r = requests.get(f"{API_BASE}/analytics/hourly-volume", timeout=10)
        return r.json() if r.status_code == 200 else []
    except Exception:
        return []

def call_predict(payload: Dict) -> Optional[Dict]:
    try:
        r = requests.post(f"{API_BASE}/predict", json=payload, timeout=15)
        return r.json() if r.status_code == 200 else None
    except Exception as e:
        st.error(f"Prediction API error: {e}")
        return None

def fetch_tickets(page: int = 1, page_size: int = 50) -> Optional[Dict]:
    try:
        r = requests.get(f"{API_BASE}/tickets?page={page}&page_size={page_size}", timeout=10)
        return r.json() if r.status_code == 200 else None
    except Exception:
        return None

# ─── Chart Helpers ────────────────────────────────────────────────────────────

DARK_TEMPLATE = "plotly_dark"
PALETTE = px.colors.qualitative.Vivid

def gauge_chart(value: float, title: str) -> go.Figure:
    color = "#ef4444" if value > 0.7 else "#f97316" if value > 0.4 else "#22c55e"
    fig = go.Figure(go.Indicator(
        mode="gauge+number",
        value=round(value * 100, 1),
        title={"text": title, "font": {"size": 14}},
        number={"suffix": "%", "font": {"size": 28}},
        gauge={
            "axis": {"range": [0, 100]},
            "bar": {"color": color},
            "steps": [
                {"range": [0, 40], "color": "#1a2e1a"},
                {"range": [40, 70], "color": "#2e2a1a"},
                {"range": [70, 100], "color": "#2e1a1a"},
            ],
        },
    ))
    fig.update_layout(height=220, template=DARK_TEMPLATE, margin=dict(t=40, b=10, l=10, r=10))
    return fig

# ─── Sidebar ──────────────────────────────────────────────────────────────────

with st.sidebar:
    st.markdown("## 🎯 Navigation")
    page = st.radio(
        "Select View",
        ["📊 Executive Overview", "⚠️ Risk Monitor", "👥 Team Performance",
         "📈 Trends", "🔮 Predict Ticket"],
        label_visibility="collapsed",
    )
    st.divider()
    st.markdown("### ⚙️ Settings")
    trend_days = st.slider("Trend Period (days)", 7, 90, 30)
    if st.button("🔄 Refresh Data"):
        st.cache_data.clear()
        st.rerun()
    st.divider()
    health_url = f"{BACKEND_URL}/health"
    try:
        hr = requests.get(health_url, timeout=5)
        status_data = hr.json()
        status_color = "🟢" if status_data.get("status") == "healthy" else "🟡"
        st.markdown(f"{status_color} **API:** {status_data.get('status','unknown').title()}")
        st.markdown(f"🗄️ **DB:** {status_data.get('database','unknown').title()}")
        st.markdown(f"📦 **v{status_data.get('version','?')}**")
    except Exception:
        st.markdown("🔴 **API:** Unreachable")

# ─── Header ───────────────────────────────────────────────────────────────────

st.markdown("""
<div class="main-header">
    <h1>🎯 Smart SLA & Ticket Triage</h1>
    <p>Intelligent support operations powered by machine learning</p>
</div>
""", unsafe_allow_html=True)

# ─── Page: Executive Overview ─────────────────────────────────────────────────

if page == "📊 Executive Overview":
    summary = fetch_summary()

    if summary:
        c1, c2, c3, c4, c5 = st.columns(5)
        metrics = [
            (c1, summary["total_tickets"], "Total Tickets", "📋"),
            (c2, summary["open_tickets"], "Open", "🟡"),
            (c3, summary["closed_tickets"], "Resolved", "✅"),
            (c4, summary["sla_breaches"], "SLA Breaches", "🚨"),
            (c5, f"{summary['sla_breach_rate']}%", "Breach Rate", "📉"),
        ]
        for col, val, lbl, icon in metrics:
            col.markdown(f"""
            <div class="metric-card">
                <div class="val">{icon} {val}</div>
                <div class="lbl">{lbl}</div>
            </div>""", unsafe_allow_html=True)
    else:
        st.warning("⚠️ Could not connect to backend API. Showing demo data.")
        summary = {"total_tickets": 0, "open_tickets": 0, "closed_tickets": 0,
                   "sla_breaches": 0, "sla_breach_rate": 0.0}

    st.divider()
    col_l, col_r = st.columns(2)

    with col_l:
        st.subheader("📊 Priority Distribution")
        pdata = fetch_priority_dist()
        if pdata:
            df_p = pd.DataFrame(pdata)
            fig = px.pie(df_p, names="priority", values="count",
                         color_discrete_sequence=["#22c55e","#eab308","#f97316","#ef4444"],
                         template=DARK_TEMPLATE, hole=0.4)
            fig.update_layout(height=300, margin=dict(t=20, b=20))
            st.plotly_chart(fig, use_container_width=True)

    with col_r:
        st.subheader("🗂️ Category Breakdown")
        cdata = fetch_category_stats()
        if cdata:
            df_c = pd.DataFrame(cdata).sort_values("total", ascending=True).tail(8)
            fig = px.bar(df_c, x="total", y="category", orientation="h",
                         color="breach_pct", color_continuous_scale="RdYlGn_r",
                         template=DARK_TEMPLATE, labels={"total":"Tickets","breach_pct":"Breach %"})
            fig.update_layout(height=300, margin=dict(t=20, b=20), coloraxis_showscale=False)
            st.plotly_chart(fig, use_container_width=True)

# ─── Page: Risk Monitor ───────────────────────────────────────────────────────

elif page == "⚠️ Risk Monitor":
    st.subheader("⚠️ SLA Risk Monitor")

    tickets_data = fetch_tickets(page_size=100)
    summary = fetch_summary()

    if summary:
        c1, c2, c3 = st.columns(3)
        breach_rate = summary["sla_breach_rate"] / 100
        c1.plotly_chart(gauge_chart(breach_rate, "SLA Breach Rate"), use_container_width=True)
        open_rate = summary["open_tickets"] / max(summary["total_tickets"], 1)
        c2.plotly_chart(gauge_chart(open_rate, "Open Ticket Rate"), use_container_width=True)
        high_risk_rate = summary["high_risk_tickets"] / max(summary["total_tickets"], 1)
        c3.plotly_chart(gauge_chart(high_risk_rate, "High Risk Rate"), use_container_width=True)

    st.divider()
    st.subheader("🚨 Recent High-Priority Tickets")

    if tickets_data and tickets_data.get("tickets"):
        df_t = pd.DataFrame(tickets_data["tickets"])
        high_risk = df_t[df_t["priority"].isin(["Critical", "High"])].head(20)
        if not high_risk.empty:
            display_cols = ["ticket_id", "priority", "category", "assigned_team", "status", "sla_breached"]
            display_cols = [c for c in display_cols if c in high_risk.columns]
            st.dataframe(
                high_risk[display_cols].style.applymap(
                    lambda v: "color: #ef4444; font-weight: bold" if v in ("Critical", True) else
                              "color: #f97316" if v == "High" else "",
                    subset=["priority", "sla_breached"] if "sla_breached" in display_cols else ["priority"]
                ),
                use_container_width=True, height=400,
            )
    else:
        st.info("No ticket data available. Submit tickets via the API.")

# ─── Page: Team Performance ───────────────────────────────────────────────────

elif page == "👥 Team Performance":
    st.subheader("👥 Support Team Performance")

    team_data = fetch_team_performance()
    if team_data:
        df_team = pd.DataFrame(team_data)

        col_l, col_r = st.columns(2)
        with col_l:
            st.markdown("#### 📊 Avg Resolution Time by Team")
            df_sorted = df_team.sort_values("avg_resolution_hours", ascending=True)
            fig = px.bar(df_sorted, x="avg_resolution_hours", y="team", orientation="h",
                         color="avg_resolution_hours", color_continuous_scale="Viridis",
                         template=DARK_TEMPLATE,
                         labels={"avg_resolution_hours": "Avg Hours", "team": "Team"})
            fig.update_layout(height=350, margin=dict(t=20, b=20), coloraxis_showscale=False)
            st.plotly_chart(fig, use_container_width=True)

        with col_r:
            st.markdown("#### 🚨 SLA Breach Rate by Team")
            df_breach = df_team.sort_values("breach_rate_pct", ascending=False)
            fig = px.bar(df_breach, x="team", y="breach_rate_pct",
                         color="breach_rate_pct", color_continuous_scale="Reds",
                         template=DARK_TEMPLATE,
                         labels={"breach_rate_pct": "Breach %", "team": "Team"})
            fig.update_layout(height=350, margin=dict(t=20, b=20), coloraxis_showscale=False,
                              xaxis_tickangle=-30)
            st.plotly_chart(fig, use_container_width=True)

        st.divider()
        st.markdown("#### 📋 Full Team Leaderboard")
        df_display = df_team.copy()
        df_display["avg_resolution_hours"] = df_display["avg_resolution_hours"].apply(
            lambda x: f"{x:.1f}h" if x else "N/A"
        )
        df_display["breach_rate_pct"] = df_display["breach_rate_pct"].apply(
            lambda x: f"{x:.1f}%"
        )
        df_display.columns = ["Team", "Total Tickets", "Avg Resolution", "SLA Breaches", "Breach Rate"]
        st.dataframe(df_display, use_container_width=True)
    else:
        st.info("No team performance data available yet.")

# ─── Page: Trends ─────────────────────────────────────────────────────────────

elif page == "📈 Trends":
    st.subheader(f"📈 Ticket Trends — Last {trend_days} Days")

    trend_data = fetch_volume_trend(trend_days)
    if trend_data:
        df_trend = pd.DataFrame(trend_data)
        df_trend["date"] = pd.to_datetime(df_trend["date"])
        df_trend = df_trend.sort_values("date")
        df_trend["7d_avg"] = df_trend["count"].rolling(7, min_periods=1).mean()

        fig = go.Figure()
        fig.add_trace(go.Bar(x=df_trend["date"], y=df_trend["count"],
                              name="Daily Volume", marker_color="#667eea", opacity=0.6))
        fig.add_trace(go.Scatter(x=df_trend["date"], y=df_trend["7d_avg"],
                                  name="7-Day Avg", line=dict(color="#a78bfa", width=2)))
        fig.update_layout(template=DARK_TEMPLATE, height=350, hovermode="x unified",
                          legend=dict(orientation="h", y=1.1),
                          margin=dict(t=20, b=20))
        st.plotly_chart(fig, use_container_width=True)

    col_l, col_r = st.columns(2)
    with col_l:
        st.markdown("#### ⏰ Ticket Volume by Hour of Day")
        hourly = fetch_hourly_volume()
        if hourly:
            df_h = pd.DataFrame(hourly).sort_values("hour")
            fig = px.area(df_h, x="hour", y="count", template=DARK_TEMPLATE,
                          color_discrete_sequence=["#764ba2"],
                          labels={"hour": "Hour (UTC)", "count": "Tickets"})
            fig.update_layout(height=280, margin=dict(t=20, b=20))
            st.plotly_chart(fig, use_container_width=True)

    with col_r:
        st.markdown("#### 📂 Category SLA Trend")
        cat_data = fetch_category_stats()
        if cat_data:
            df_cat = pd.DataFrame(cat_data).sort_values("breach_pct", ascending=False).head(8)
            fig = px.scatter(df_cat, x="avg_hours", y="breach_pct", size="total",
                             color="category", template=DARK_TEMPLATE,
                             labels={"avg_hours":"Avg Hrs","breach_pct":"Breach %","total":"Volume"},
                             title="Category Risk Matrix")
            fig.update_layout(height=280, margin=dict(t=40, b=20))
            st.plotly_chart(fig, use_container_width=True)

# ─── Page: Predict Ticket ──────────────────────────────────────────────────────

elif page == "🔮 Predict Ticket":
    st.subheader("🔮 Real-Time Ticket Risk Prediction")
    st.markdown("Enter ticket details to get instant ML-powered predictions.")

    with st.form("predict_form"):
        col1, col2 = st.columns(2)
        with col1:
            priority = st.selectbox("Priority", ["Low", "Medium", "High", "Critical"])
            customer_type = st.selectbox("Customer Type", ["Free", "Standard", "Premium", "Enterprise"])
        with col2:
            category = st.selectbox("Category (Optional)", ["Auto-Detect"] +
                ["Database","Network","Authentication","Billing","Performance",
                 "UI/UX","API","Security","Integration","Data Loss","Other"])

        ticket_text = st.text_area(
            "Ticket Description",
            placeholder="Describe the issue in detail...",
            height=120,
        )
        submitted = st.form_submit_button("🚀 Run Prediction", use_container_width=True)

    if submitted and ticket_text.strip():
        payload = {
            "priority": priority,
            "customer_type": customer_type,
            "ticket_text": ticket_text,
            "category": None if category == "Auto-Detect" else category,
        }

        with st.spinner("Running ML inference..."):
            result = call_predict(payload)

        if result:
            st.success("✅ Prediction Complete")
            r1, r2, r3, r4 = st.columns(4)
            risk_colors = {"Critical":"🔴","High":"🟠","Medium":"🟡","Low":"🟢"}
            risk_icon = risk_colors.get(result.get("risk_level","Low"),"⚪")

            r1.metric("📂 Category", result.get("predicted_category","N/A"))
            r2.metric("👥 Recommended Team", result.get("recommended_team","N/A"))
            r3.metric("⏱️ Est. Resolution", f"{result.get('predicted_resolution_hours',0):.1f}h")
            r4.metric(f"{risk_icon} Risk Level", result.get("risk_level","N/A"))

            sla_prob = result.get("sla_breach_probability", 0)
            st.markdown(f"### SLA Breach Probability: `{sla_prob:.1%}`")
            st.progress(sla_prob)

            st.plotly_chart(
                gauge_chart(sla_prob, "SLA Breach Risk"),
                use_container_width=False,
            )

            if result.get("processing_time_ms"):
                st.caption(f"⚡ Inference time: {result['processing_time_ms']:.1f}ms | Model v{result.get('model_version','1.0.0')}")
        else:
            st.error("Prediction failed. Check that the backend API is running.")
    elif submitted:
        st.warning("Please enter a ticket description.")

# ─── Footer ───────────────────────────────────────────────────────────────────

st.divider()
st.markdown(
    "<div style='text-align:center;color:#6b7280;font-size:0.8rem'>"
    "Smart SLA & Ticket Triage System | Built with FastAPI + XGBoost + Streamlit"
    "</div>",
    unsafe_allow_html=True,
)
