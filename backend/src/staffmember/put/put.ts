import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffMember";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

// Interfaces
interface StaffMemberInput {
  name?: string;
  email?: string;
  cell?: string;
  role?: "admin" | "manager" | "staff";
}

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;
    const staffMemberId = event.pathParameters?.staffMemberId;

    if (!salonId || !staffMemberId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error:
            "Both salonId and staffMemberId are required in path parameters",
        }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data: StaffMemberInput = JSON.parse(event.body);

    // --- Basic validation ---
    if (data.name && data.name.length > 24) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Name must be max 24 chars" }),
      };
    }

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "A valid email is required" }),
      };
    }

    if (data.cell && !/^\+\d{11,15}$/.test(data.cell)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Cell must be in format +14165551234" }),
      };
    }

    if (data.role && !["admin", "manager", "staff"].includes(data.role)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Role must be one of: admin | manager | staff",
        }),
      };
    }

    // --- Check if salon exists ---
    const salonRes = await client.send(
      new GetCommand({ TableName: SALON_TABLE, Key: { salonId } })
    );
    if (!salonRes.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: `Salon '${salonId}' not found` }),
      };
    }

    // --- Check if staff exists ---
    const staffRes = await client.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: { salonId, staffMemberId },
      })
    );
    if (!staffRes.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Staff member '${staffMemberId}' not found`,
        }),
      };
    }

    // --- Check for duplicate email (if provided) ---
    if (data.email) {
      // Query by email from GSI and filter manually
      const emailQuery = await client.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          IndexName: "email-index", // ✅ use your GSI
          KeyConditionExpression: "email = :email",
          ExpressionAttributeValues: {
            ":email": data.email,
          },
        })
      );

      const duplicate = emailQuery.Items?.find(
        (item) =>
          item.salonId === salonId && item.staffMemberId !== staffMemberId
      );

      if (duplicate) {
        return {
          statusCode: 400,
          body: JSON.stringify({
            error: `Email '${data.email}' already exists for another staff member in this salon.`,
          }),
        };
      }
    }

    // --- Build update expression ---
    const updateExpressions: string[] = [];
    const expressionAttributeValues: Record<string, any> = {};
    const expressionAttributeNames: Record<string, string> = {};

    if (data.name) {
      updateExpressions.push("#name = :name");
      expressionAttributeValues[":name"] = data.name;
      expressionAttributeNames["#name"] = "name";
    }

    if (data.email) {
      updateExpressions.push("#email = :email");
      expressionAttributeValues[":email"] = data.email;
      expressionAttributeNames["#email"] = "email";
    }

    if (data.cell) {
      updateExpressions.push("#cell = :cell");
      expressionAttributeValues[":cell"] = data.cell;
      expressionAttributeNames["#cell"] = "cell";
    }

    if (data.role) {
      updateExpressions.push("#role = :role");
      expressionAttributeValues[":role"] = data.role;
      expressionAttributeNames["#role"] = "role";
    }

    if (updateExpressions.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "No fields provided for update" }),
      };
    }

    const updateCommand = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { salonId, staffMemberId },
      UpdateExpression: `SET ${updateExpressions.join(", ")}`,
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
      ReturnValues: "ALL_NEW",
    });

    const updateResult = await client.send(updateCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Staff member updated successfully",
        staffMember: updateResult.Attributes,
      }),
    };
  } catch (err) {
    console.error("Error updating staff member:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
