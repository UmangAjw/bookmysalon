import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { APIGatewayProxyHandler } from "aws-lambda";

// --- Configuration ---
const s3 = new S3Client({});
const BUCKET_NAME = "my-test-bucket-umangajw";
const URL_EXPIRATION_SECONDS = 1800; // 30 minutes (1800 seconds)

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const salonId = event.pathParameters?.salonId;

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: "Missing required path parameter: salonId",
        }),
      };
    }

    // 1. List all reports for the salon
    const listResp = await s3.send(
      new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `reports/${salonId}/`,
      })
    );

    // 2. Map and generate a Presigned URL for each report
    const reports = await Promise.all(
      listResp.Contents?.map(async (obj) => {
        const s3Key = obj.Key;
        if (!s3Key) return null; // Skip if no key (shouldn't happen with Contents)

        const fileName = s3Key.split("/").pop();

        // --- PRESIGNED URL GENERATION LOGIC ---
        // Create the GetObject command object
        const command = new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: s3Key,
          // Optional: Instruct the browser to download the file with a specific name
          ResponseContentDisposition: `attachment; filename="${fileName}"`,
        });

        // Generate the secure, time-limited URL
        const presignedUrl = await getSignedUrl(s3, command, {
          expiresIn: URL_EXPIRATION_SECONDS,
        });
        // ---------------------------------------

        return {
          fileName: fileName,
          s3Key: s3Key,
          generatedAt: obj.LastModified,
          // Use the secure, temporary URL instead of the insecure direct s3Url
          downloadUrl: presignedUrl,
        };
      }) || []
    );

    // Filter out any null values just in case
    const validReports = reports.filter((r) => r !== null);

    return {
      statusCode: 200,
      body: JSON.stringify({ reports: validReports }),
    };
  } catch (err: any) {
    console.error("Error listing reports:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Failed to list reports",
        error: err.message,
      }),
    };
  }
};
