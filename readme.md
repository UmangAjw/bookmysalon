# BookMySalon

**BookMySalon** is a web application that enables salons to create an efficient management system to handle staff members, staff schedules, services, and appointments. It provides salon administrators with detailed daily reports, including booking details, analytics on popular services, staff appointment counts, and even a heatmap of peak hours to help make informed staffing decisions. Additionally, the platform features a lightweight marketplace where users can browse different salons and services and book appointments with just a single click.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [ER Diagram](#er-diagram)
- [Architecture](#architecture)
- [Screenshots](#screenshots)

---

## Features

- Manage salon operations smoothly, including staff, schedules, services, and appointments
- Receive comprehensive daily reports with:
  - Detailed booking summaries
  - Insights on the most requested services
  - Staff workload and appointment counts
  - Visual heatmaps showing peak hours for better planning
- Explore a compact marketplace to discover salons and services
- Book appointments quickly with just one click
- Secure user authentication and personal profile management

---

## Tech Stack

- **Frontend:** React with Material UI
- **Programming Languages:** TypeScript (for React and Lambda), Python (for generating admin reports)
- **Backend:** Node.js
- **Database:** DynamoDB
- **Authentication:** AWS Cognito
- **Infrastructure as Code (IaC):** Terraform
- **Other AWS Services:**
  - AWS Lambda for serverless backend functions
  - AWS S3 for frontend hosting and report storage
  - AWS CloudFront for frontend content delivery
  - AWS ECR & AWS ECS Fargate for running Python Docker containers to generate admin reports
  - AWS CloudWatch for monitoring and debugging

---

## ER Diagram

![ER Diagram](docs/assets/er.png)

---

## Architecture

![Architecture](docs/assets/architecture-color.jpg)

---

## Screenshots

1. Create Admin
   ![Create Admin](docs/assets/create-admin.png)

2. Salon Onboarding
   ![Salon Onboarding](docs/assets/salon-onboarding.png)

3. Salon Home Page
   ![Salon Home](docs/assets/salon-home.png)

4. Staff Management
   ![Staff Management](docs/assets/staff-management.png)

5. Services Management
   ![Services Management](docs/assets/services-management.png)

6. Staff Schedule
   ![Staff Schedule](docs/assets/staff-schedule.png)

7. Appointment
   ![Appointment](docs/assets/appointment.png)

8. Admin Report
   ![Admin Report](docs/assets/admin-report.png)

9. Salon Marketplace
   ![Salon MarketPlace](docs/assets/salon-marketplace.png)
