data "archive_file" "lambda_zip" {
  type        = "zip"
  source_dir  = var.lambda_source_dir
  output_path = "${path.module}/lambda-${var.lambda_function_name}.zip"
}

resource "aws_lambda_function" "this" {
  function_name    = "${var.project_name}-lambda"
  role             = var.lambda_role_arn
  handler          = "${var.handler_file_name}.handler"
  runtime          = "nodejs18.x"
  environment {
    variables = var.environment_variables
  }
  architectures    = ["arm64"]
  filename         = data.archive_file.lambda_zip.output_path
  source_code_hash = data.archive_file.lambda_zip.output_base64sha256
}
