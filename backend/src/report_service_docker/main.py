import os
from datetime import datetime, date
from services.api_client import SalonAPIClient
from services.report_generator import ReportGenerator
import config
import boto3
import uuid

def upload_to_s3(local_path, bucket, key):
    """Upload local PDF to S3"""
    s3 = boto3.client("s3")
    s3.upload_file(local_path, bucket, key)
    print(f"✅ Uploaded to s3://{bucket}/{key}")

def main():
    salon_id = os.environ.get("SALON_ID", config.salon_id)
    report_date_str = os.environ.get("REPORT_DATE")

    if report_date_str:
        try:
            report_date = datetime.strptime(report_date_str, "%Y-%m-%d").date()
        except ValueError:
            print(f"⚠️ Invalid date format: {report_date_str}, using today's date.")
            report_date = date.today()
    else:
        report_date = date.today()

    os.makedirs("output", exist_ok=True)
    job_id = str(uuid.uuid4())[:8]
    output_file = f"output/salon_report_{salon_id}_{report_date}_{job_id}.pdf"

    api_client = SalonAPIClient(config.BASE_API_URL)
    generator = ReportGenerator(api_client)

    print(f"Generating report for salon {salon_id} on {report_date} ...")
    generator.generate_daily_report(salon_id, report_date, output_file)
    print(f"Report generated: {output_file}")

    
    bucket = os.environ.get("OUTPUT_S3_BUCKET")
    if bucket:
        key = f"reports/{salon_id}/{report_date}/{os.path.basename(output_file)}"
        upload_to_s3(output_file, bucket, key)

if __name__ == "__main__":
    main()
