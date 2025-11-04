import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffSchedule";
const STAFF_TABLE = "StaffMember";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

interface StaffScheduleInput {
  date: string; // YYYY-MM-DD
  staffMemberId: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: "available" | "booked" | "off";
}

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing salonId in path parameters" }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data: StaffScheduleInput = JSON.parse(event.body);

    // Basic validation
    if (!data.date || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid or missing date (YYYY-MM-DD)" }),
      };
    }

    if (!data.staffMemberId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "staffMemberId is required" }),
      };
    }

    if (!data.startTime || !/^\d{2}:\d{2}$/.test(data.startTime)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid or missing startTime (HH:mm)" }),
      };
    }

    if (!data.endTime || !/^\d{2}:\d{2}$/.test(data.endTime)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid or missing endTime (HH:mm)" }),
      };
    }

    if (!["available", "booked", "off"].includes(data.status)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Status must be one of: available | booked | off",
        }),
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

    // Verify staff member exists and belongs to salon
    const staffCheck = await client.send(
      new GetCommand({
        TableName: STAFF_TABLE,
        Key: { salonId, staffMemberId: data.staffMemberId },
      })
    );

    if (!staffCheck.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Staff member '${data.staffMemberId}' not found in this salon`,
        }),
      };
    }

    // Build composite sort key
    const sortKey = `${data.date}#${data.staffMemberId}`;

    // Build item
    const scheduleItem = {
      salonId,
      "date#staffMemberId": sortKey,
      date: data.date,
      staffMemberId: data.staffMemberId,
      startTime: data.startTime,
      endTime: data.endTime,
      status: data.status,
      createdAt: new Date().toISOString(),
    };

    // Save to DynamoDB
    const putCommand = new PutCommand({
      TableName: TABLE_NAME,
      Item: scheduleItem,
      ConditionExpression:
        "attribute_not_exists(#pk) AND attribute_not_exists(#sk)",
      ExpressionAttributeNames: {
        "#pk": "salonId",
        "#sk": "date#staffMemberId",
      },
    });

    await client.send(putCommand);

    return {
      statusCode: 201,
      body: JSON.stringify({
        message: "Staff schedule created successfully",
        schedule: scheduleItem,
      }),
    };
  } catch (err) {
    console.error("Error creating schedule:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
