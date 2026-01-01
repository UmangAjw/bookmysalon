# -----------------------
# DynamoDB Tables
# -----------------------
module "salon_table" {
  source     = "./modules/dynamodb_table"
  table_name = "Salon"
  hash_key   = "salonId"
  attributes = [
    { name = "salonId", type = "S" }
  ]
  tags = { Project = var.project_name }
}

module "service_table" {
  source     = "./modules/dynamodb_table"
  table_name = "Service"
  hash_key   = "salonId"
  range_key = "serviceId"

  attributes = [
    { name = "salonId", type = "S" },
    { name = "serviceId", type = "S" }
  ]
  tags = { Project = var.project_name }
}

module "staffmember_table" {
  source     = "./modules/dynamodb_table"
  table_name = "StaffMember"
  hash_key   = "salonId"
  range_key = "staffMemberId"

  attributes = [
    { name = "salonId", type = "S" },
    { name = "staffMemberId", type = "S" },
    { name = "email", type = "S" }
  ]

  global_secondary_indexes = [ 
    {
    name            = "email-index"
    hash_key        = "email"
    range_key       = "salonId"
    projection_type = "ALL"
    }
  ]

  tags = { Project = var.project_name }
}

module "staffschedule_table" {
  source     = "./modules/dynamodb_table"
  table_name = "StaffSchedule"
  hash_key   = "salonId"
  range_key  = "date#staffMemberId"

  attributes = [
    { name = "salonId", type = "S" },
    { name = "staffMemberId", type = "S" },
    { name = "date", type = "S" },
    { name = "date#staffMemberId", type = "S" }
  ]

  global_secondary_indexes = [ 
    {
    name            = "staffMemberId-index"
    hash_key        = "staffMemberId"
    range_key       = "date"
    projection_type = "ALL"
    }
  ]

  tags = {
    Project = var.project_name
  }
}

module "appointment_table" {
  source     = "./modules/dynamodb_table"
  table_name = "Appointment"
  hash_key   = "salonId"
  range_key  = "appointmentId"

  attributes = [
    { name = "salonId", type = "S" },
    { name = "appointmentId", type = "S" },
    { name = "staffMemberId", type = "S" },
    { name = "date", type = "S" }
  ]

  global_secondary_indexes = [
    {
      name            = "staffMemberId-index"
      hash_key        = "staffMemberId"
      range_key       = "date"
      projection_type = "ALL"
    }
  ]

  tags = {
    Project = var.project_name
  }
}



# -----------------------
# IAM Role for all Lambdas
# -----------------------
resource "aws_iam_role" "lambda_role" {
  name = "${var.project_name}-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action    = "sts:AssumeRole"
        Effect    = "Allow"
        Principal = { Service = "lambda.amazonaws.com" }
      }
    ]
  })
}

# Attach AWS Managed Lambda basic execution policy
resource "aws_iam_role_policy_attachment" "basic_execution" {
  role       = aws_iam_role.lambda_role.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# Inline policy granting access to all DynamoDB tables
resource "aws_iam_role_policy" "dynamodb_access" {
  name = "${var.project_name}-lambda-dynamodb"
  role = aws_iam_role.lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = flatten([
      for table_arn in [
        module.salon_table.table_arn,
        module.service_table.table_arn,
        module.staffmember_table.table_arn,
        module.staffschedule_table.table_arn,
        module.appointment_table.table_arn
      ] : [
        # Table-level permissions
        {
          Effect   = "Allow"
          Action   = [
            "dynamodb:GetItem",
            "dynamodb:PutItem",
            "dynamodb:UpdateItem",
            "dynamodb:DeleteItem",
            "dynamodb:Scan",
            "dynamodb:Query",
            "dynamodb:BatchGetItem"
          ]
          Resource = table_arn
        },
        # Index-level permissions (covers all GSIs)
        {
          Effect   = "Allow"
          Action   = [
            "dynamodb:Query",
            "dynamodb:Scan"
          ]
          Resource = "${table_arn}/index/*"
        }
      ]
    ])
  })
}

# Lambda ECS, EC2, S3

resource "aws_iam_role_policy" "lambda_ecs_permissions" {
  name = "lambdaEcsTriggerPolicy"
  role = aws_iam_role.lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "ecs:RunTask",
          "iam:PassRole",
          "ecs:ListClusters",
          "ecs:ListTaskDefinitions",
          "ec2:DescribeSubnets",
          "ec2:DescribeSecurityGroups"
        ],
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role_policy" "lambda_s3_list_policy" {
  name = "lambdaS3ListPolicy"
  role = aws_iam_role.lambda_role.id

  policy = jsonencode({
    Version = "2012-10-17",
    Statement: [
      {
        Effect = "Allow",
        Action = [
          "s3:ListBucket"
        ],
        Resource = "arn:aws:s3:::${var.output_s3_bucket}"
      },
      {
        Effect = "Allow",
        Action = [
          "s3:GetObject",
          "s3:PutObject"
        ],
        Resource = "arn:aws:s3:::${var.output_s3_bucket}/*"
      }
    ]
  })
}



# -----------------------
# Single API Gateway & stage
# -----------------------
resource "aws_apigatewayv2_api" "http_api" {
  name          = "${var.project_name}-http-api"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = var.allow_origins # your frontend
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["Content-Type", "Authorization"]
    max_age       = 3600
  }
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.http_api.id
  name        = "$default"
  auto_deploy = true
}

# -----------------------
# Lambda Functions & Lambda permission & API Gateway lambda integration
# -----------------------
module "create_salon" {
  source             = "./modules/lambda_function"
  project_name       = "${var.project_name}-createSalon"
  lambda_source_dir  = "${path.root}/../backend/src/salon/post"
  lambda_role_arn    = aws_iam_role.lambda_role.arn
  api_id             = aws_apigatewayv2_api.http_api.id
  routes             = ["POST /api/salon"]
  handler_file_name  = "post"
  lambda_function_name = "createSalon"
}

module "get_salon" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-getSalon"
  lambda_source_dir = "${path.root}/../backend/src/salon/get"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["GET /api/salon", "GET /api/salon/{id}"]
  handler_file_name  = "get"
  lambda_function_name = "getSalon"
}

module "update_salon" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-updateSalon"
  lambda_source_dir = "${path.root}/../backend/src/salon/put"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["PUT /api/salon/{id}"]
  handler_file_name  = "put"
  lambda_function_name = "updateSalon"
}

module "delete_salon" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-deleteSalon"
  lambda_source_dir = "${path.root}/../backend/src/salon/delete"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["DELETE /api/salon/{id}"]
  handler_file_name  = "delete"
  lambda_function_name = "deleteSalon"
}

module "create_service" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-createService"
  lambda_source_dir = "${path.root}/../backend/src/service/post"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["POST /api/service/{salonId}"]
  handler_file_name  = "post"
  lambda_function_name = "createService"
}

module "get_service" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-getService"
  lambda_source_dir = "${path.root}/../backend/src/service/get"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["GET /api/service/{salonId}", "GET /api/service/{salonId}/{serviceId}"]
  handler_file_name  = "get"
  lambda_function_name = "getService"
}

module "update_service" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-updateService"
  lambda_source_dir = "${path.root}/../backend/src/service/put"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["PUT /api/service/{salonId}/{serviceId}"]
  handler_file_name  = "put"
  lambda_function_name = "updateService"
}

module "delete_service" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-deleteService"
  lambda_source_dir = "${path.root}/../backend/src/service/delete"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["DELETE /api/service/{salonId}/{serviceId}"]
  handler_file_name  = "delete"
  lambda_function_name = "deleteService"
}

module "create_staffmember" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-createStaffMember"
  lambda_source_dir = "${path.root}/../backend/src/staffmember/post"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["POST /api/staffmember/{salonId}"]
  handler_file_name  = "post"
  lambda_function_name = "createStaffMember"
}

module "get_staffmember" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-getStaffMember"
  lambda_source_dir = "${path.root}/../backend/src/staffmember/get"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["GET /api/staffmember", "GET /api/staffmember/{salonId}", "GET /api/staffmember/{salonId}/{staffMemberId}"]
  handler_file_name  = "get"
  lambda_function_name = "getStaffMember"
}

module "update_staffmember" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-updateStaffMember"
  lambda_source_dir = "${path.root}/../backend/src/staffmember/put"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["PUT /api/staffmember/{salonId}/{staffMemberId}"]
  handler_file_name  = "put"
  lambda_function_name = "updateStaffMember"
}

module "delete_staffmember" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-deleteStaffMember"
  lambda_source_dir = "${path.root}/../backend/src/staffmember/delete"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["DELETE /api/service/{salonId}/{staffMemberId}"]
  handler_file_name  = "delete"
  lambda_function_name = "deleteStaffMember"
}

module "create_staffschedule" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-createStaffSchedule"
  lambda_source_dir = "${path.root}/../backend/src/staffschedule/post"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["POST /api/staffschedule/{salonId}"]
  handler_file_name  = "post"
  lambda_function_name = "createStaffSchedule"
}

module "get_staffschedule" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-getStaffSchedule"
  lambda_source_dir = "${path.root}/../backend/src/staffschedule/get"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["GET /api/staffschedule/{salonId}"]
  handler_file_name  = "get"
  lambda_function_name = "getStaffSchedule"
}

module "update_staffschedule" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-updateStaffSchedule"
  lambda_source_dir = "${path.root}/../backend/src/staffschedule/put"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["PUT /api/staffschedule/{salonId}/{staffMemberId}/{date}"]
  handler_file_name  = "put"
  lambda_function_name = "updateStaffSchedule"
}

module "delete_staffschedule" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-deleteStaffSchedule"
  lambda_source_dir = "${path.root}/../backend/src/staffschedule/delete"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["DELETE /api/staffschedule/{salonId}/{staffMemberId}/{date}"]
  handler_file_name  = "delete"
  lambda_function_name = "deleteStaffSchedule"
}

module "create_appointment" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-createAppointment"
  lambda_source_dir = "${path.root}/../backend/src/appointment/post"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["POST /api/appointment/{salonId}"]
  handler_file_name  = "post"
  lambda_function_name = "createAppointment"
}

module "get_appointment" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-getAppointment"
  lambda_source_dir = "${path.root}/../backend/src/appointment/get"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["GET /api/appointment/{salonId}", "GET /api/appointment/{salonId}/{appointmentId}"]
  handler_file_name  = "get"
  lambda_function_name = "getAppointment"
}

module "update_appointment" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-updateAppointment"
  lambda_source_dir = "${path.root}/../backend/src/appointment/put"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["PUT /api/appointment/{salonId}/{appointmentId}"]
  handler_file_name  = "put"
  lambda_function_name = "updateAppointment"
}

module "delete_appointment" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-deleteAppointment"
  lambda_source_dir = "${path.root}/../backend/src/appointment/delete"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["DELETE /api/appointment/{salonId}/{appointmentId}"]
  handler_file_name  = "delete"
  lambda_function_name = "deleteAppointment"
}

module "create_report" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-createReport"
  lambda_source_dir = "${path.root}/../backend/src/report/post"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["POST /api/report/{salonId}"]
  handler_file_name  = "post"
  lambda_function_name = "createReport"

  /* resource "aws_lambda_function" "api" {
  environment {
    variables = {
      ECS_CLUSTER_ARN         = var.ecs_cluster_arn
      ECS_TASK_DEFINITION_ARN = var.ecs_task_definition_arn
      ECS_SUBNET_ID           = var.ecs_subnet_id
      ECS_SECURITY_GROUP_ID   = var.ecs_security_group_id
      OUTPUT_S3_BUCKET        = var.output_s3_bucket
    }
  }
  }*/

  environment_variables = {
    ECS_CLUSTER_ARN         = var.ecs_cluster_arn
    ECS_TASK_DEFINITION_ARN = var.ecs_task_definition_arn
    ECS_SUBNET_ID           = var.ecs_subnet_id
    ECS_SECURITY_GROUP_ID   = var.ecs_security_group_id
    OUTPUT_S3_BUCKET        = var.output_s3_bucket
  }
}

module "get_report" {
  source            = "./modules/lambda_function"
  project_name      = "${var.project_name}-getReport"
  lambda_source_dir = "${path.root}/../backend/src/report/get"
  lambda_role_arn   = aws_iam_role.lambda_role.arn
  api_id            = aws_apigatewayv2_api.http_api.id
  routes            = ["GET /api/report/{salonId}"]
  handler_file_name  = "get"
  lambda_function_name = "getReport"
}
# -----------------------
# Lambda Functions: permission, API gateway integration, routes
# -----------------------

locals {
  lambdas = {
    create_salon = {
      module_ref = module.create_salon
      route_key  = "POST /api/salon"
    }
    get_all_salon = {
      module_ref = module.get_salon
      route_key  = "GET /api/salon"
    }
    get_salon_by_id = {
      module_ref = module.get_salon
      route_key  = "GET /api/salon/{id}"
    }
    update_salon = {
      module_ref = module.update_salon
      route_key  = "PUT /api/salon/{id}"
    }
    delete_salon = {
      module_ref = module.delete_salon
      route_key  = "DELETE /api/salon/{id}"
    }

    create_service = {
      module_ref = module.create_service
      route_key  = "POST /api/service/{salonId}"
    }
    get_all_service = {
      module_ref = module.get_service
      route_key  = "GET /api/service/{salonId}"
    }
    get_service_by_id = {
      module_ref = module.get_service
      route_key  = "GET /api/service/{salonId}/{serviceId}"
    }
    update_service = {
      module_ref = module.update_service
      route_key  = "PUT /api/service/{salonId}/{serviceId}"
    }
    delete_service = {
      module_ref = module.delete_service
      route_key  = "DELETE /api/service/{salonId}/{serviceId}"
    }

    create_staffmember = {
      module_ref = module.create_staffmember
      route_key  = "POST /api/staffmember/{salonId}"
    }
    get_staffmember_by_email = {
      module_ref = module.get_staffmember
      route_key  = "GET /api/staffmember"
    }
    get_all_staffmember = {
      module_ref = module.get_staffmember
      route_key  = "GET /api/staffmember/{salonId}"
    }
    get_staffmember_by_id = {
      module_ref = module.get_staffmember
      route_key  = "GET /api/staffmember/{salonId}/{staffMemberId}"
    }
    update_staffmember = {
      module_ref = module.update_staffmember
      route_key  = "PUT /api/staffmember/{salonId}/{staffMemberId}"
    }
    delete_staffmember = {
      module_ref = module.delete_staffmember
      route_key  = "DELETE /api/staffmember/{salonId}/{staffMemberId}"
    }

    create_staffschedule = {
      module_ref = module.create_staffschedule
      route_key  = "POST /api/staffschedule/{salonId}"
    }
    get_all_staffschedule = {
      module_ref = module.get_staffschedule
      route_key  = "GET /api/staffschedule/{salonId}"
    }
    update_staffschedule = {
      module_ref = module.update_staffschedule
      route_key  = "PUT /api/staffschedule/{salonId}/{staffMemberId}/{date}"
    }
    delete_staffschedule = {
      module_ref = module.delete_staffschedule
      route_key  = "DELETE /api/staffschedule/{salonId}/{staffMemberId}/{date}"
    }

    create_appointment = {
      module_ref = module.create_appointment
      route_key  = "POST /api/appointment/{salonId}"
    }
    get_appointment = {
      module_ref = module.get_appointment
      route_key  = "GET /api/appointment/{salonId}"
    }
    get_appointment_by_appid = {
      module_ref = module.get_appointment
      route_key  = "GET /api/appointment/{salonId}/{appointmentId}"
    }
    update_appointment = {
      module_ref = module.update_appointment
      route_key  = "PUT /api/appointment/{salonId}/{appointmentId}"
    }
    delete_appointment = {
      module_ref = module.delete_appointment
      route_key  = "DELETE /api/appointment/{salonId}/{appointmentId}"
    }

    create_report = {
      module_ref = module.create_report
      route_key  = "POST /api/report/{salonId}"
    }
    get_report = {
      module_ref = module.get_report
      route_key  = "GET /api/report/{salonId}"
    }
  }
}

resource "aws_lambda_permission" "allow_apigw_invoke" {
  for_each     = local.lambdas
  statement_id = "AllowAPIGatewayInvoke-${each.key}"
  action       = "lambda:InvokeFunction"
  function_name = each.value.module_ref.lambda_function_name
  principal    = "apigateway.amazonaws.com"
  source_arn   = "${aws_apigatewayv2_api.http_api.execution_arn}/*/*"
}

resource "aws_apigatewayv2_integration" "lambda_integration" {
  for_each           = local.lambdas
  api_id             = aws_apigatewayv2_api.http_api.id
  integration_type   = "AWS_PROXY"
  connection_type    = "INTERNET"
  description        = "${each.key} Lambda Integration"
  integration_uri    = each.value.module_ref.invoke_arn
}

# -----------------------
# Cognito User Pool
# -----------------------

resource "aws_cognito_user_pool" "salon_pool" {
  name = "salon-app-user-pool"

  # --- Core attributes ---
  schema {
    name                 = "email"
    required             = true
    attribute_data_type  = "String"
    mutable              = true
  }

  # --- Custom attribute: role ---
  schema {
    name                 = "role"
    attribute_data_type  = "String"
    mutable              = true
  }

  # --- Custom attribute: cell ---
  schema {
    name                 = "cell"
    attribute_data_type  = "String"
    mutable              = true
    string_attribute_constraints {
      min_length = 11
      max_length = 15
    }
  }

  auto_verified_attributes = ["email"]

  password_policy {
    minimum_length    = 8
    require_lowercase = true
    require_uppercase = true
    require_numbers   = true
  }

  # --- Important: prevent apply errors if schema already exists ---
  lifecycle {
    ignore_changes = [schema]
  }
}


resource "aws_cognito_user_pool_client" "salon_app_client" {
  name         = "salon-app-client"
  user_pool_id = aws_cognito_user_pool.salon_pool.id
  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
    "ALLOW_USER_SRP_AUTH"
  ]
  prevent_user_existence_errors = "ENABLED"
}

resource "aws_cognito_user_group" "admin_group" {
  name         = "admin"
  user_pool_id = aws_cognito_user_pool.salon_pool.id
  description  = "Salon administrators"
}

resource "aws_cognito_user_group" "manager_group" {
  name         = "manager"
  user_pool_id = aws_cognito_user_pool.salon_pool.id
  description  = "Salon managers"
}

# -----------------------
# Cognito Authorizer for API Gateway
# -----------------------
resource "aws_apigatewayv2_authorizer" "cognito_auth" {
  api_id          = aws_apigatewayv2_api.http_api.id
  name            = "CognitoAuthorizer"
  authorizer_type = "JWT"

  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    audience = [aws_cognito_user_pool_client.salon_app_client.id] # Client ID of your app
    issuer   = "https://${aws_cognito_user_pool.salon_pool.endpoint}" # Cognito issuer
  }
}

# OPEN ROUTES
resource "aws_apigatewayv2_route" "open_routes" {
  for_each = {
    for k, v in local.lambdas :
    k => v
    if (
      contains(["GET"], split(" ", v.route_key)[0]) ||
      v.route_key == "POST /api/appointment/{salonId}"
    )
  }

  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = each.value.route_key
  target    = "integrations/${aws_apigatewayv2_integration.lambda_integration[each.key].id}"
}

# PROTECTED ROUTES — exclude all routes that already exist in open_routes
resource "aws_apigatewayv2_route" "protected_routes" {
  for_each = {
    for k, v in local.lambdas :
    k => v
    if (
      !contains(keys(aws_apigatewayv2_route.open_routes), k) &&
      contains(["POST", "PUT", "DELETE"], split(" ", v.route_key)[0])
    )
  }

  api_id    = aws_apigatewayv2_api.http_api.id
  route_key = each.value.route_key
  target    = "integrations/${aws_apigatewayv2_integration.lambda_integration[each.key].id}"

  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.cognito_auth.id
}
