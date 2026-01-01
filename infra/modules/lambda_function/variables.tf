variable "project_name" {}
variable "lambda_source_dir" {}
variable "lambda_role_arn" {}
variable "api_id" {}
variable "routes" {
  type = list(string)
}
variable "handler_file_name" {
  description = "The function file name (without .js/.ts) for the Lambda handler"
  type        = string
}
variable "lambda_function_name" {
  description = "The function name in AWS lambda substring"
  type        = string
}

variable "environment" {
  description = "Configuration for the Lambda function's environment variables."
  type = object({
    variables = map(string)
  })
  # Set a default to handle cases where the environment block is optional
  default = {
    variables = {}
  }
}

variable "environment_variables" {
  description = "Environment variables for the lambda"
  type        = map(string)
  default     = {}
}