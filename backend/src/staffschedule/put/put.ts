import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { UpdateCommand, GetCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffSchedule";
const STAFF_TABLE = "StaffMember";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

interface StaffScheduleInput {
  date: string; // YYYY-MM-DD
  staffMemberId: string;
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  status?: "available" | "booked" | "off";
}

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;
    const staffMemberId = event.pathParameters?.staffMemberId;
    const date = event.pathParameters?.date;

    if (!salonId || !staffMemberId || !date) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error:
            "salonId, staffMemberId and date are required in path parameters",
        }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data: StaffScheduleInput = JSON.parse(event.body);

    // ------------------ Validate salon exists ------------------
    const salonCheck = await client.send(
      new GetCommand({ TableName: SALON_TABLE, Key: { salonId } })
    );
    if (!salonCheck.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: `Salon '${salonId}' not found` }),
      };
    }

    // ------------------ Validate staff member exists ------------------
    const staffCheck = await client.send(
      new GetCommand({
        TableName: STAFF_TABLE,
        Key: { salonId, staffMemberId },
      })
    );
    if (!staffCheck.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Staff member '${staffMemberId}' not found in this salon`,
        }),
      };
    }

    // ------------------ Validate fields ------------------
    if (data.startTime && !/^\d{2}:\d{2}$/.test(data.startTime)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid startTime" }),
      };
    }
    if (data.endTime && !/^\d{2}:\d{2}$/.test(data.endTime)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid endTime" }),
      };
    }
    if (data.status && !["available", "booked", "off"].includes(data.status)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Invalid status" }),
      };
    }

    // Build composite sort key
    const sortKey = `${date}#${staffMemberId}`;

    // Build update expression dynamically
    const updateExpressions: string[] = [];
    const expressionAttributeValues: Record<string, any> = {};
    const expressionAttributeNames: Record<string, string> = {};

    if (data.startTime) {
      updateExpressions.push("#startTime = :startTime");
      expressionAttributeValues[":startTime"] = data.startTime;
      expressionAttributeNames["#startTime"] = "startTime";
    }
    if (data.endTime) {
      updateExpressions.push("#endTime = :endTime");
      expressionAttributeValues[":endTime"] = data.endTime;
      expressionAttributeNames["#endTime"] = "endTime";
    }
    if (data.status) {
      updateExpressions.push("#status = :status");
      expressionAttributeValues[":status"] = data.status;
      expressionAttributeNames["#status"] = "status";
    }

    if (updateExpressions.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "No fields to update" }),
      };
    }

    // ------------------ Update schedule ------------------
    const updateCommand = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: {
        salonId,
        "date#staffMemberId": sortKey,
      },
      UpdateExpression: `SET ${updateExpressions.join(", ")}`,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
      ReturnValues: "ALL_NEW",
    });

    const result = await client.send(updateCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Staff schedule updated successfully",
        schedule: result.Attributes,
      }),
    };
  } catch (err) {
    console.error("Error updating schedule:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
