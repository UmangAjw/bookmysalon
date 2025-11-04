import {
  ECSClient,
  RunTaskCommand,
  // REMOVED: ListClustersCommand, ListTaskDefinitionsCommand
} from "@aws-sdk/client-ecs";
import // REMOVED: EC2Client, DescribeSubnetsCommand, DescribeSecurityGroupsCommand
"@aws-sdk/client-ec2";
import type { APIGatewayProxyHandler } from "aws-lambda";

const ecs = new ECSClient({});
// REMOVED: const ec2 = new EC2Client({});

// --- Fetch all required variables from the Lambda's environment ---
// This is faster and more reliable than API lookups
const CLUSTER_ARN = process.env.ECS_CLUSTER_ARN;
const TASK_DEFINITION_ARN = process.env.ECS_TASK_DEFINITION_ARN;
const SUBNET_ID = process.env.ECS_SUBNET_ID;
const SECURITY_GROUP_ID = process.env.ECS_SECURITY_GROUP_ID;
const OUTPUT_S3_BUCKET = process.env.OUTPUT_S3_BUCKET;

// Quick check to ensure all necessary environment variables are set
if (
  !CLUSTER_ARN ||
  !TASK_DEFINITION_ARN ||
  !SUBNET_ID ||
  !SECURITY_GROUP_ID ||
  !OUTPUT_S3_BUCKET
) {
  throw new Error(
    "Missing critical environment variables (ECS_CLUSTER_ARN, etc.). Check Lambda configuration."
  );
}

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const salonId = event.pathParameters?.salonId;
    const reportDate = event.queryStringParameters?.reportDate;

    if (!salonId || !reportDate) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Missing required parameters: salonId or reportDate",
        }),
      };
    }

    // --- All Discovery Logic (REMOVED) ---
    // The required variables are now available globally from environment

    // --- Run ECS Task ---
    await ecs.send(
      new RunTaskCommand({
        cluster: CLUSTER_ARN, // Use environment variable
        taskDefinition: TASK_DEFINITION_ARN, // Use environment variable
        launchType: "FARGATE",
        networkConfiguration: {
          awsvpcConfiguration: {
            subnets: [SUBNET_ID!], // Use environment variable
            securityGroups: [SECURITY_GROUP_ID!], // Use environment variable
            assignPublicIp: "ENABLED",
          },
        },
        overrides: {
          containerOverrides: [
            {
              name: "salon-report-container",
              environment: [
                { name: "SALON_ID", value: salonId },
                { name: "REPORT_DATE", value: reportDate },
                { name: "OUTPUT_S3_BUCKET", value: OUTPUT_S3_BUCKET }, // Use environment variable
              ],
            },
          ],
        },
      })
    );

    return {
      statusCode: 202,
      body: JSON.stringify({
        message: "Report generation started. Expected ready in ~5 minutes.",
        salonId,
        reportDate,
      }),
    };
  } catch (err: any) {
    console.error("Error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Failed to trigger report generation",
        error: err.message,
      }),
    };
  }
};
