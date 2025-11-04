from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle
from reportlab.lib import colors
from datetime import date
import os


def build_pdf(
    salon_name: str,
    salon_address: str,
    report_date: date,
    total_revenue: float,
    appointments_df,
    charts: dict,
    output_file: str,
):
    c = canvas.Canvas(output_file, pagesize=A4)
    width, height = A4

    # Header
    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, height - 50, f"{salon_name} — Daily Report")
    c.setFont("Helvetica", 12)
    c.drawString(50, height - 70, f"Address: {salon_address}")
    c.drawString(50, height - 90, f"Date: {report_date}")
    c.drawString(50, height - 110, f"Total Revenue: ${total_revenue:.2f}")

    # Table
    table_data = [["Staff", "Client", "Duration (mins)", "Total ($)", "Time"]] + appointments_df[
    ["staff", "client", "duration_mins", "price", "time"]
    ].values.tolist()

    # Increase row spacing and adjust layout
    table = Table(table_data, colWidths=[110, 110, 90, 70, 60])
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#333333")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 10),
            ("TOPPADDING", (0, 0), (-1, 0), 6),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ])
    )

    table.wrapOn(c, width, height)
    table.drawOn(c, 40, height - 550)

    c.showPage()
    # Charts
    y_offset = height - 300
    for label, img_path in charts.items():
        if os.path.exists(img_path):
            c.drawImage(img_path, 50, y_offset, width=480, height=220, preserveAspectRatio=True, mask="auto")
            y_offset -= 240

    c.showPage()
    c.save()
