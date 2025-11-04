import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffMember";
const SALON_TABLE = "Salon";
const EMAIL_INDEX = "email-index"; // must match Terraform GSI name

const client = new DynamoDBClient({});

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;
    const staffMemberId = event.pathParameters?.staffMemberId;
    const email = event.queryStringParameters?.email;

    console.log("EVENT:", JSON.stringify(event, null, 2));

    // 🆕 Case 0: Fetch staff by email (using GSI)
    // e.g. GET /staffmember?email=user@example.com
    if (email) {
      const queryByEmail = new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: EMAIL_INDEX,
        KeyConditionExpression: "email = :email",
        ExpressionAttributeValues: {
          ":email": email.toLowerCase(),
        },
        Limit: 1, // Expect 1 match
      });

      const emailResult = await client.send(queryByEmail);

      if (!emailResult.Items || emailResult.Items.length === 0) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `No staff member found with email '${email}'`,
          }),
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify(emailResult.Items[0]),
      };
    }

    // 🧱 Case 1: Missing salonId — still invalid unless querying by email
    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "salonId is required in path parameters",
        }),
      };
    }

    // 🧭 Case 2: Validate salon existence
    const salonCheck = new GetCommand({
      TableName: SALON_TABLE,
      Key: { salonId },
    });

    const salonResult = await client.send(salonCheck);

    if (!salonResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Salon with id '${salonId}' doesn't exist`,
        }),
      };
    }

    // 👤 Case 3: Fetch specific staff member
    if (staffMemberId) {
      const staffCheck = new GetCommand({
        TableName: TABLE_NAME,
        Key: { salonId, staffMemberId },
      });

      const staffResult = await client.send(staffCheck);

      if (!staffResult.Item) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `Staff member with id '${staffMemberId}' not found in salon '${salonId}'`,
          }),
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify(staffResult.Item),
      };
    }

    // 👥 Case 4: Fetch all staff in this salon
    const queryCommand = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "salonId = :salonId",
      ExpressionAttributeValues: {
        ":salonId": salonId,
      },
    });

    const result = await client.send(queryCommand);

    return {
      statusCode: 200,
      body: JSON.stringify(result.Items ?? []),
    };
  } catch (err) {
    console.error("Lambda Error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
