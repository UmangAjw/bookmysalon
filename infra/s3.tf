resource "aws_s3_bucket" "report_bucket" {
  bucket = "my-test-bucket-umangajw"

  tags = {
    Name        = "Salon Report Bucket"
    Environment = "dev"
  }
}

resource "aws_s3_bucket_public_access_block" "report_bucket_public_access_block" {
  bucket = aws_s3_bucket.report_bucket.id

  # Setting all four flags to false disables public access blocking
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}