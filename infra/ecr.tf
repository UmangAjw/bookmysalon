resource "aws_ecr_repository" "salon_report_generator" {
  name                 = "salon-report-generator"
  image_tag_mutability = "MUTABLE"

  tags = {
    Name        = "Salon Report Generator"
    Environment = "dev"
  }
}

resource "aws_ecr_lifecycle_policy" "salon_report_generator_policy" {
  repository = aws_ecr_repository.salon_report_generator.name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Keep last 2 images"
        selection = {
          tagStatus   = "any"
          countType   = "imageCountMoreThan"
          countNumber = 2
        }
        action = {
          type = "expire"
        }
      }
    ]
  })
}
