output "api_endpoint" {
  value = aws_apigatewayv2_api.http_api.api_endpoint
}

output "salon_table_name" {
  value = module.salon_table.table_name
}

output "service_table_name" {
  value = module.service_table.table_name
}

output "staffmember_table_name" {
  value = module.staffmember_table.table_name
}

output "cognito_user_pool_id" {
  value = aws_cognito_user_pool.salon_pool.id
}

output "cognito_app_client_id" {
  value = aws_cognito_user_pool_client.salon_app_client.id
}

output "aws_region" {
  value = var.aws_region
}

output "ecr_repository_url" {
  description = "URL of the ECR repository for the salon report generator"
  value       = aws_ecr_repository.salon_report_generator.repository_url
}

output "cloudfront_url" {
  value = aws_cloudfront_distribution.frontend_distribution.domain_name
}
