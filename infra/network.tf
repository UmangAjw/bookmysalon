##############################################################
# VPC
##############################################################
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags = { Name = "salon-reports-vpc" }
}

##############################################################
# Internet Gateway
##############################################################
resource "aws_internet_gateway" "gw" {
  vpc_id = aws_vpc.main.id
  tags   = { Name = "salon-reports-igw" }
}

##############################################################
# Public Subnet
##############################################################
resource "aws_subnet" "public_subnet" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true
  availability_zone       = "us-east-2a"
  tags = { Name = "salon-reports-public-subnet" }
}

##############################################################
# Route Table
##############################################################
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.gw.id
  }
}

resource "aws_route_table_association" "public_assoc" {
  subnet_id      = aws_subnet.public_subnet.id
  route_table_id = aws_route_table.public.id
}

##############################################################
# Security Group (for ECS tasks)
##############################################################
resource "aws_security_group" "ecs_sg" {
  name        = "salon-reports-ecs-sg"
  description = "Allow outbound internet access"
  vpc_id      = aws_vpc.main.id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "salon-reports-sg" }
}

##############################################################
# Outputs
##############################################################
output "public_subnet_id" {
  value = aws_subnet.public_subnet.id
}

output "ecs_security_group_id" {
  value = aws_security_group.ecs_sg.id
}
