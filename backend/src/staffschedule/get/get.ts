import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { QueryCommand, GetCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffSchedule";
const SALON_TABLE = "Salon";
const STAFF_TABLE = "StaffMember";
const client = new DynamoDBClient({});

// Query options:
// 1️⃣ /api/salon/{salonId}/schedules       → get all schedules for salon
// 2️⃣ /api/salon/{salonId}/schedules?date=2025-10-05
// 3️⃣ /api/salon/{salonId}/schedules?staffMemberId=abc123
// 4️⃣ /api/salon/{salonId}/schedules?staffMemberId=abc123&date=2025-10-05

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;
    const date = event.queryStringParameters?.date;
    const staffMemberId = event.queryStringParameters?.staffMemberId;

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "salonId is required in path" }),
      };
    }

    // Verify salon exists
    const salonCheck = await client.send(
      new GetCommand({
        TableName: SALON_TABLE,
        Key: { salonId },
      })
    );
    if (!salonCheck.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: `Salon '${salonId}' not found` }),
      };
    }

    let result;

    // Case 1: staffMemberId + date (exact match)
    if (staffMemberId && date) {
      const key = `${date}#${staffMemberId}`;
      const cmd = new GetCommand({
        TableName: TABLE_NAME,
        Key: { salonId, "date#staffMemberId": key },
      });
      const res = await client.send(cmd);
      result = res.Item ? [res.Item] : [];
    }

    // Case 2: staffMemberId only → query GSI
    else if (staffMemberId) {
      const cmd = new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: "staffMemberId-index",
        KeyConditionExpression: "staffMemberId = :s",
        ExpressionAttributeValues: {
          ":s": staffMemberId,
        },
      });
      const res = await client.send(cmd);
      result = res.Items || [];
    }

    // Case 3: date only → query by begins_with in sort key
    else if (date) {
      const cmd = new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression:
          "salonId = :sid AND begins_with(#sk, :datePrefix)",
        ExpressionAttributeNames: {
          "#sk": "date#staffMemberId",
        },
        ExpressionAttributeValues: {
          ":sid": salonId,
          ":datePrefix": date,
        },
      });
      const res = await client.send(cmd);
      result = res.Items || [];
    }

    // Case 4: all schedules for salon
    else {
      const cmd = new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: "salonId = :sid",
        ExpressionAttributeValues: {
          ":sid": salonId,
        },
      });
      const res = await client.send(cmd);
      result = res.Items || [];
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ schedules: result }),
    };
  } catch (err) {
    console.error("Error fetching schedules:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
