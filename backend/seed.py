"""
Database seeding script to generate realistic test data.
Creates 80 tickets with varying statuses, categories, priorities,
and timestamps spread over the last 30 days.
"""

import sys
import os
import uuid
import random
from datetime import datetime, timedelta, timezone

# Add the backend folder to sys.path so we can import app modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.orm import Session
from app.core.database import SessionLocal, create_all_tables
from app.models.ticket import Ticket
from app.models.prediction import Prediction, ApiLog
from app.ml.inference import inference_engine

# Realistic ticket templates grouped by category
TEMPLATES = {
    "Database": [
        "Database connection timeout on production cluster. Getting 504 errors.",
        "PostgreSQL connection pool exhausted. Need to increase max_connections.",
        "Slow query warning: SELECT * FROM transactions taking > 5 seconds.",
        "DB replication lag is increasing. Primary and replica are out of sync.",
        "Database backup failed with error: Disk full.",
    ],
    "Network": [
        "VPN connection dropping every 10 minutes for remote employees.",
        "DNS resolution failure for external API gateway subdomain.",
        "Firewall blocking incoming traffic on port 443 in staging env.",
        "High packet loss detected on the primary office fiber line.",
        "Internal router configuration error causing network partition.",
    ],
    "Authentication": [
        "Users reporting login failures with OAuth 2.0 provider.",
        "MFA SMS codes are not being delivered to customers in EU.",
        "Password reset links expiring instantly. Token validation failing.",
        "SSO integration with Okta fails with SAML response error.",
        "JWT token validation failing on /api/v1/user endpoint.",
    ],
    "Billing": [
        "Enterprise customer charged twice for June subscription.",
        "Stripe invoice status showing failed but customer was charged.",
        "Unable to upgrade subscription from Standard to Premium. Form error.",
        "Refund request for order #82713 not processed yet.",
        "Billing dashboard showing incorrect usage credits.",
    ],
    "Performance": [
        "Dashboard loading very slowly. Takes up to 10 seconds to render.",
        "API latency spike on GET /tickets endpoint. High CPU usage.",
        "Memory leak suspected in backend worker process. Server OOM.",
        "Page freezing on Chrome when loading large datasets.",
        "Image upload taking too long and failing with gateway timeout.",
    ],
    "UI/UX": [
        "Top navigation bar overlapping with page contents on mobile.",
        "Dark mode button is not visible on settings page.",
        "Form submission button has missing hover state and disabled styling.",
        "Layout broken on Safari browser for ticket creation page.",
        "Font sizes on the dashboard are inconsistent and hard to read.",
    ],
    "API": [
        "GET /api/v1/analytics/summary returns 500 Internal Server Error.",
        "API documentation /docs page is not loading.",
        "Missing Access-Control-Allow-Origin header on /api/v1/predict endpoint.",
        "Webhook notification failing to deliver payload to customer url.",
        "API rate limit header showing incorrect remaining requests.",
    ],
    "Security": [
        "Potential SQL injection vulnerability identified in search endpoint.",
        "Unauthorized access to admin settings detected from IP 192.168.1.5.",
        "XSS vulnerability in user profile comments field.",
        "Sensitive user data exposed in unencrypted debug logs.",
        "SSL certificate expiring in 5 days for main domain.",
    ],
    "Integration": [
        "Slack integration not posting ticket alerts to #support channel.",
        "Jira sync failed: Issue key not found in destination project.",
        "Salesforce webhook payload schema mismatch error.",
        "GitHub actions deployment workflow failing on test suite.",
        "HubSpot CRM contact sync is failing for new leads.",
    ],
    "Data Loss": [
        "Customer reports uploaded PDF attachments are missing from ticket #902.",
        "Data loss warning: Export CSV is missing last 3 hours of transactions.",
        "S3 bucket sync error. Uploaded files not found on replica bucket.",
        "Database migration rolled back, user metadata from yesterday is missing.",
        "User profile pictures disappeared from dashboard.",
    ]
}

def seed_data():
    create_all_tables()
    db: Session = SessionLocal()
    
    try:
        # Clear existing data
        print("Clearing existing database tables...")
        db.query(Prediction).delete()
        db.query(Ticket).delete()
        db.query(ApiLog).delete()
        db.commit()
        print("Existing data cleared successfully.")
        
        # Generate new tickets
        print("Generating 80 new tickets with realistic predictions...")
        
        now = datetime.now(timezone.utc)
        
        priorities = ["Low", "Medium", "High", "Critical"]
        priority_weights = [0.3, 0.4, 0.2, 0.1]
        
        customer_types = ["Free", "Standard", "Premium", "Enterprise"]
        customer_weights = [0.2, 0.4, 0.3, 0.1]
        
        tickets_to_create = 80
        
        for i in range(tickets_to_create):
            # Select random category
            category = random.choice(list(TEMPLATES.keys()))
            text = random.choice(TEMPLATES[category])
            
            # Select random priority and customer type based on weights
            priority = random.choices(priorities, weights=priority_weights, k=1)[0]
            customer_type = random.choices(customer_types, weights=customer_weights, k=1)[0]
            
            # Determine email
            email = f"user{i}@example.com"
            
            # Date creation spread over the last 30 days
            days_ago = random.uniform(0.1, 30.0)
            created_at = now - timedelta(days=days_ago)
            
            # Determine status based on age
            # Newer tickets are more likely to be Open or In Progress
            # Older tickets are more likely to be Resolved or Closed
            if days_ago < 2:
                status = random.choices(["Open", "In Progress"], weights=[0.7, 0.3], k=1)[0]
            elif days_ago < 7:
                status = random.choices(["Open", "In Progress", "Resolved"], weights=[0.2, 0.5, 0.3], k=1)[0]
            else:
                status = random.choices(["In Progress", "Resolved", "Closed"], weights=[0.1, 0.5, 0.4], k=1)[0]
                
            # Create ticket object
            ticket_id = f"TKT-{uuid.uuid4().hex[:8].upper()}"
            
            # SLA breached determination:
            # Let's say if it's High/Critical, SLA breach is more likely if unresolved after 1 day
            # If standard/free, SLA is longer (e.g. 3 days)
            sla_breached = False
            resolved_at = None
            resolution_hours = None
            
            sla_threshold_days = 1.0 if priority in ["Critical", "High"] else 3.0
            
            if status in ["Resolved", "Closed"]:
                # Resolution time
                res_days = random.uniform(0.05, 5.0)
                resolved_at = created_at + timedelta(days=res_days)
                # Cap resolved_at at now
                if resolved_at > now:
                    resolved_at = now
                    res_days = (now - created_at).total_seconds() / 86400.0
                resolution_hours = res_days * 24.0
                if res_days > sla_threshold_days:
                    sla_breached = True
            else:
                # Unresolved
                current_age_days = (now - created_at).total_seconds() / 86400.0
                if current_age_days > sla_threshold_days:
                    sla_breached = True
            
            # Run prediction logic using inference engine to populate predictions table
            pred_res = inference_engine.run_full_inference(
                priority=priority,
                customer_type=customer_type,
                ticket_text=text,
                category=category
            )
            
            ticket = Ticket(
                ticket_id=ticket_id,
                ticket_text=text,
                priority=priority,
                customer_type=customer_type,
                category=category,
                customer_email=email,
                assigned_team=pred_res["recommended_team"],
                status=status,
                sla_breached=sla_breached,
                created_at=created_at,
                resolved_at=resolved_at,
                resolution_hours=resolution_hours
            )
            
            db.add(ticket)
            db.flush() # get ticket.id
            
            # Create prediction record
            prediction = Prediction(
                ticket_id=ticket.id,
                predicted_category=pred_res["predicted_category"],
                recommended_team=pred_res["recommended_team"],
                sla_breach_probability=pred_res["sla_breach_probability"],
                predicted_resolution_hours=pred_res["predicted_resolution_hours"],
                model_version=pred_res["model_version"],
                processing_time_ms=pred_res["processing_time_ms"]
            )
            db.add(prediction)
            
            # Optional ApiLog
            api_log = ApiLog(
                request_id=str(uuid.uuid4()),
                endpoint="/api/v1/tickets",
                method="POST",
                status_code=201,
                request_body=text[:100],
                response_body="{}",
                processing_time_ms=pred_res["processing_time_ms"],
                client_ip="127.0.0.1",
                created_at=created_at
            )
            db.add(api_log)
            
        db.commit()
        print(f"Successfully seeded {tickets_to_create} tickets!")
    except Exception as exc:
        db.rollback()
        print(f"Seeding failed: {exc}")
        raise exc
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
