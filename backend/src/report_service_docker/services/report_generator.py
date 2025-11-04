import pandas as pd
from datetime import date
from .chart_utils import generate_pie_chart, generate_heatmap
from .pdf_builder import build_pdf
from .api_client import SalonAPIClient
import logging

logger = logging.getLogger(__name__)

class ReportGenerator:
    def __init__(self, api_client: SalonAPIClient):
        self.api_client = api_client

    def generate_daily_report(self, salon_id: str, report_date: date, output_file: str):
        # Fetch data
        salon_info = self.api_client.get_salon(salon_id)
        appointments = self.api_client.get_appointments(salon_id, report_date)
        staff_members = self.api_client.get_staff_members(salon_id)
        services = self.api_client.get_services(salon_id)

        # Build lookup maps
        staff_map = {s["staffMemberId"]: s["name"] for s in staff_members}
        service_map = {s["serviceId"]: s["name"] for s in services}

        # Prepare DataFrame
        records = []
        for appt in appointments:
            staff_name = staff_map.get(appt["staffMemberId"], "Unknown")
            service_names = [service_map.get(sid, sid) for sid in appt["services"]]
            records.append({
                "staff": staff_name,
                "client": appt["clientName"],
                "duration_mins": sum(
                    [next((s["duration"] for s in services if s["serviceId"] == sid), 0)
                    for sid in appt["services"]]
                ),
                "price": appt["totalPrice"],
                "time": appt["startTime"],
                "hour": int(appt["startTime"].split(":")[0])
            })


        df = pd.DataFrame(records)
        if df.empty:
            logger.warning("No appointments found for this date.")
            return

        # Compute aggregates
        # ---- Step 2: Compute aggregates ----
        total_revenue = df["price"].sum()
        staff_summary = df.groupby("staff").size().sort_values(ascending=False)
        hourly_count = df.groupby("hour").size()

        # ---- Build service summary directly from appointments ----
        all_service_ids = [sid for appt in appointments for sid in appt["services"]]
        service_counts = {}
        for sid in all_service_ids:
            service_name = next((s["name"] for s in services if s["serviceId"] == sid), sid)
            service_counts[service_name] = service_counts.get(service_name, 0) + 1

        service_summary = pd.Series(service_counts).sort_values(ascending=False)


        # Generate charts
        charts = {
            "services": "charts/services_pie.png",
            "staff": "charts/staff_pie.png",
            "heatmap": "charts/heatmap.png",
        }
        # Bigger service chart, show counts
        generate_pie_chart(service_summary, "Service Distribution (Count)", charts["services"], show_counts=True, size=(7, 7))

        # Appointments per Staff (counts)
        generate_pie_chart(staff_summary, "Appointments per Staff (Count)", charts["staff"], show_counts=True, size=(6, 6))

        generate_heatmap(df, charts["heatmap"])

        # Build PDF
        address = salon_info.get("address", {})
        formatted_address = ", ".join(
            filter(None, [address.get("streetNumber"), address.get("streetName"), address.get("city"), address.get("province"), address.get("postalCode"), address.get("country")])
        )

        build_pdf(
            salon_info.get("name", "Unknown Salon"),
            formatted_address,
            report_date,
            total_revenue,
            df,
            charts,
            output_file,
        )

        logger.info(f"✅ Report generated: {output_file}")
