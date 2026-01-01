variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "us-east-2"
}

variable "project_name" {
  description = "Project name for resource naming"
  type        = string
  default     = "bookmysalon"
}

variable "env" {
  description = "dev"
  type        = string
  default     = "dev"
}

variable "allow_origins" {
  type = list(string)
  description = "Allowed origins for CORS"
}

variable "ecs_cluster_arn" {
  type        = string
  description = "ECS cluster ARN"
}

variable "ecs_task_definition_arn" {
  type        = string
  description = "ECS task definition ARN"
}

variable "ecs_subnet_id" {
  type        = string
  description = "ECS subnet ID for Fargate"
}

variable "ecs_security_group_id" {
  type        = string
  description = "Security group ID for ECS task"
}

variable "output_s3_bucket" {
  type        = string
  description = "S3 bucket name for output"
}

variable "environment_variables" {
  description = "Environment variables for the lambda"
  type        = map(string)
  default     = {}
}