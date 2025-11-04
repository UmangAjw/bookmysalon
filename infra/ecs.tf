##############################################################
# ECS Cluster
##############################################################
resource "aws_ecs_cluster" "salon_reports_cluster" {
  name = "salon-reports-cluster"
}

##############################################################
# IAM Role for ECS Task Execution
##############################################################
resource "aws_iam_role" "ecs_task_execution_role" {
  name = "ecsTaskExecutionRole-salon-reports"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
      }
    ]
  })
}

# Attach managed policy for ECS task execution (ECR + logs)
resource "aws_iam_role_policy_attachment" "ecs_task_execution_role_policy" {
  role       = aws_iam_role.ecs_task_execution_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Custom inline policy: allow upload to your specific S3 bucket
resource "aws_iam_role_policy" "ecs_s3_upload_policy" {
  name = "ecsS3UploadPolicy"
  role = aws_iam_role.ecs_task_execution_role.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "s3:PutObject",
          "s3:GetObject"
        ],
        Resource = "arn:aws:s3:::my-test-bucket-umangajw/*"
      }
    ]
  })
}

##############################################################
# CloudWatch Log Group for ECS logs
##############################################################
resource "aws_cloudwatch_log_group" "salon_reports_log_group" {
  name              = "/ecs/salon-reports"
  retention_in_days = 7
}

##############################################################
# ECS Task Definition
##############################################################
resource "aws_ecs_task_definition" "salon_report_task" {
  family                   = "salon-report-task"
  network_mode              = "awsvpc"
  requires_compatibilities  = ["FARGATE"]
  cpu                       = "256"    # 0.25 vCPU
  memory                    = "512"    # 0.5 GB
  execution_role_arn        = aws_iam_role.ecs_task_execution_role.arn
  task_role_arn = aws_iam_role.ecs_task_role.arn

  container_definitions = jsonencode([
    {
      name      = "salon-report-container"
      image     = "${aws_ecr_repository.salon_report_generator.repository_url}:latest"
      essential = true
      environment = [
        { name = "OUTPUT_S3_BUCKET", value = "my-test-bucket-umangajw" }
      ]
      logConfiguration = {
        logDriver = "awslogs"
        options = {
          awslogs-group         = aws_cloudwatch_log_group.salon_reports_log_group.name
          awslogs-region        = var.aws_region
          awslogs-stream-prefix = "ecs"
        }
      }
    }
  ])
}

##############################################################
# IAM Role for ECS Task (App logic permissions)
##############################################################
resource "aws_iam_role" "ecs_task_role" {
  name = "ecsTaskRole-salon-reports"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Principal = {
          Service = "ecs-tasks.amazonaws.com"
        }
        Action = "sts:AssumeRole"
      }
    ]
  })
}

# Attach S3 access permissions for your app
resource "aws_iam_policy" "ecs_task_s3_policy" {
  name        = "ecsTaskS3AccessPolicy-salon-reports"
  description = "Allow ECS task to access the report bucket"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:ListBucket"
        ]
        Resource = [
          "arn:aws:s3:::${var.output_s3_bucket}",
          "arn:aws:s3:::${var.output_s3_bucket}/*"
        ]
      }
    ]
  })
}

# Attach the S3 policy to the ECS task role
resource "aws_iam_role_policy_attachment" "ecs_task_s3_attach" {
  role       = aws_iam_role.ecs_task_role.name
  policy_arn = aws_iam_policy.ecs_task_s3_policy.arn
}


##############################################################
# ECS Cluster Outputs
##############################################################
output "ecs_cluster_name" {
  value = aws_ecs_cluster.salon_reports_cluster.name
}

output "ecs_task_definition_arn" {
  value = aws_ecs_task_definition.salon_report_task.arn
}
