"""
Synthetic dataset generator for Smart SLA & Ticket Triage System.
Generates 12,000 realistic support tickets with proper distributions.
"""

import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List

import numpy as np
import pandas as pd

# ─── Configuration ────────────────────────────────────────────────────────────

N_TICKETS = 12_000
RANDOM_SEED = 42
random.seed(RANDOM_SEED)
np.random.seed(RANDOM_SEED)

OUTPUT_DIR = Path(__file__).parent
RAW_DIR = OUTPUT_DIR / "raw"
PROCESSED_DIR = OUTPUT_DIR / "processed"
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

# ─── Lookup Tables ─────────────────────────────────────────────────────────────

PRIORITIES = ["Low", "Medium", "High", "Critical"]
PRIORITY_WEIGHTS = [0.30, 0.35, 0.25, 0.10]

CUSTOMER_TYPES = ["Free", "Standard", "Premium", "Enterprise"]
CUSTOMER_WEIGHTS = [0.35, 0.30, 0.20, 0.15]

CATEGORIES = [
    "Database", "Network", "Authentication", "Billing",
    "Performance", "UI/UX", "API", "Security",
    "Integration", "Data Loss", "Other",
]

TEAMS = {
    "Database": "Backend Team",
    "Network": "Infrastructure Team",
    "Authentication": "Security Team",
    "Billing": "Finance Team",
    "Performance": "Backend Team",
    "UI/UX": "Frontend Team",
    "API": "Backend Team",
    "Security": "Security Team",
    "Integration": "DevOps Team",
    "Data Loss": "Data Engineering Team",
    "Other": "General Support",
}

# SLA thresholds in hours per priority
SLA_HOURS = {"Low": 72, "Medium": 24, "High": 8, "Critical": 2}

# Mean resolution hours per priority
RESOLUTION_MEAN = {"Low": 48, "Medium": 20, "High": 6, "Critical": 1.5}

TICKET_TEMPLATES = {
    "Database": [
        "Database connection timeout on production server",
        "MySQL replication lag causing data inconsistency",
        "PostgreSQL query execution extremely slow",
        "Database disk space nearly full on primary node",
        "Cannot connect to database after migration",
        "Index corruption detected in user_sessions table",
        "Deadlock errors occurring frequently in checkout flow",
        "Database backup job failing every night",
    ],
    "Network": [
        "VPN disconnecting intermittently for remote users",
        "DNS resolution failing for internal services",
        "High network latency between data centers",
        "Firewall blocking outbound HTTPS traffic",
        "Load balancer health checks returning 503",
        "Packet loss detected on primary uplink",
        "BGP route flapping causing network instability",
    ],
    "Authentication": [
        "SSO login returning 403 Forbidden error",
        "OAuth token expiry not handled correctly",
        "MFA code not being delivered via SMS",
        "Password reset emails not sending",
        "SAML assertion validation failing",
        "User accounts getting locked after one login attempt",
        "JWT token expiring too quickly in mobile app",
    ],
    "Billing": [
        "Invoice not generated for last month subscription",
        "Duplicate charge appearing on credit card statement",
        "Payment gateway returning timeout on checkout",
        "Promo code not being applied at checkout",
        "Cannot download invoice PDF from billing portal",
        "Subscription upgrade not reflecting in account",
        "Refund not processed after 14 business days",
    ],
    "Performance": [
        "Application response time exceeds 10 seconds",
        "Memory leak causing server restart every 6 hours",
        "API endpoint /search returning results slowly",
        "Dashboard loading spinner never completing",
        "High CPU utilization on web server pods",
        "Mobile app laggy during peak hours",
        "Report generation timing out for large datasets",
    ],
    "UI/UX": [
        "Button click not responding on Safari browser",
        "Modal dialog not closing properly on mobile",
        "Data table pagination broken after filter applied",
        "Dark mode colors incorrect in settings page",
        "Form validation messages not displaying",
        "Export to CSV button missing from reports page",
        "Charts not rendering in Internet Explorer",
    ],
    "API": [
        "REST API returning 500 on POST /orders endpoint",
        "Webhook not triggering on payment completion",
        "Rate limiting incorrectly blocking valid requests",
        "API response missing required fields in schema",
        "CORS error when calling API from React frontend",
        "GraphQL mutation returning null unexpectedly",
        "API documentation outdated for v2 endpoints",
    ],
    "Security": [
        "Suspicious login attempts from unknown IP addresses",
        "XSS vulnerability discovered in comment field",
        "SSL certificate expired on staging environment",
        "SQL injection attempt detected in access logs",
        "Unauthorized data access by deleted user account",
        "API key exposed in public GitHub repository",
        "GDPR data export request not fulfilled in time",
    ],
    "Integration": [
        "Salesforce sync failing with authentication error",
        "Slack notification integration stopped working",
        "Zapier webhook not receiving event payloads",
        "Google Workspace SSO configuration broken",
        "HubSpot CRM data not syncing with our platform",
        "Stripe payment webhook events being dropped",
        "AWS S3 file upload integration returning 403",
    ],
    "Data Loss": [
        "User reports files deleted from shared workspace",
        "Database rollback removed 3 hours of transaction data",
        "Email attachments missing from archived messages",
        "Audit log records missing from compliance report",
        "Customer data not found after account migration",
        "Backup restoration incomplete — missing recent records",
    ],
    "Other": [
        "Need help configuring notification preferences",
        "Account setup incomplete after registration",
        "Feature request: bulk CSV import for contacts",
        "Documentation link returning 404 error",
        "Onboarding wizard not completing final step",
        "Language setting reverting to English on refresh",
    ],
}


def generate_ticket_text(category: str) -> str:
    """Generate a realistic ticket description for a given category."""
    template = random.choice(TICKET_TEMPLATES[category])
    # Add variation
    suffixes = [
        "",
        " — affecting multiple users.",
        " Started after latest deployment.",
        " Critical for our business operations.",
        " Happening since this morning.",
        " Please prioritize urgently.",
        " Our team is blocked by this issue.",
    ]
    return template + random.choice(suffixes)


def compute_resolution_hours(
    priority: str, customer_type: str, category: str
) -> float:
    """Simulate resolution time with business-logic noise."""
    base = RESOLUTION_MEAN[priority]
    # Enterprise/Premium get faster resolution
    customer_factor = {"Free": 1.5, "Standard": 1.1, "Premium": 0.8, "Enterprise": 0.6}
    # Some categories are harder
    category_factor = {
        "Data Loss": 1.8, "Security": 1.5, "Database": 1.2,
        "Integration": 1.3, "Network": 1.1, "Other": 0.9,
    }
    noise = np.random.lognormal(0, 0.4)
    hours = base * customer_factor[customer_type] * category_factor.get(category, 1.0) * noise
    return round(max(0.5, hours), 2)


def compute_sla_breached(resolution_hours: float, priority: str) -> bool:
    """Determine if the ticket breached its SLA."""
    threshold = SLA_HOURS[priority]
    return resolution_hours > threshold


def generate_dataset(n: int = N_TICKETS) -> pd.DataFrame:
    """Generate a synthetic dataset of n support tickets."""
    print(f"Generating {n:,} synthetic support tickets...")

    start_date = datetime(2024, 1, 1, tzinfo=timezone.utc)
    end_date = datetime(2025, 6, 1, tzinfo=timezone.utc)
    date_range_seconds = int((end_date - start_date).total_seconds())

    records = []
    for i in range(1, n + 1):
        priority = random.choices(PRIORITIES, weights=PRIORITY_WEIGHTS)[0]
        customer_type = random.choices(CUSTOMER_TYPES, weights=CUSTOMER_WEIGHTS)[0]
        category = random.choice(CATEGORIES)
        ticket_text = generate_ticket_text(category)
        assigned_team = TEAMS[category]
        resolution_hours = compute_resolution_hours(priority, customer_type, category)
        sla_breached = compute_sla_breached(resolution_hours, priority)

        created_offset = random.randint(0, date_range_seconds)
        created_at = start_date + timedelta(seconds=created_offset)
        resolved_at = created_at + timedelta(hours=resolution_hours)
        status = random.choices(
            ["Resolved", "Closed", "Open", "In Progress"],
            weights=[0.50, 0.20, 0.20, 0.10],
        )[0]

        records.append({
            "ticket_id": f"TKT-{i:07d}",
            "created_at": created_at.isoformat(),
            "resolved_at": resolved_at.isoformat() if status in ("Resolved", "Closed") else None,
            "priority": priority,
            "customer_type": customer_type,
            "ticket_text": ticket_text,
            "assigned_team": assigned_team,
            "category": category,
            "status": status,
            "sla_breached": sla_breached,
            "resolution_hours": resolution_hours if status in ("Resolved", "Closed") else None,
        })

    df = pd.DataFrame(records)
    print(f"  SLA Breach Rate : {df['sla_breached'].mean():.1%}")
    print(f"  Priority Dist   : {df['priority'].value_counts().to_dict()}")
    return df


if __name__ == "__main__":
    df = generate_dataset(N_TICKETS)

    raw_path = RAW_DIR / "sample_dataset.csv"
    df.to_csv(raw_path, index=False)
    print(f"\n[OK] Raw dataset saved: {raw_path}")

    # Processed copy (filled NAs for training)
    df_proc = df.copy()
    df_proc["resolved_at"] = df_proc["resolved_at"].fillna(df_proc["created_at"])
    df_proc["resolution_hours"] = df_proc["resolution_hours"].fillna(
        df_proc["resolution_hours"].median()
    )
    processed_path = PROCESSED_DIR / "processed_tickets.csv"
    df_proc.to_csv(processed_path, index=False)
    print(f"[OK] Processed dataset saved: {processed_path}")
    print(f"\nTotal rows: {len(df):,}")
