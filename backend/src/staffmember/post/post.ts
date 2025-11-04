import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutCommand, GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { nanoid } from "nanoid";

const TABLE_NAME = "StaffMember";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

// Interfaces
interface StaffMemberInput {
  name: string;
  email: string;
  cell: string;
  role: "admin" | "manager" | "staff";
}

// Lambda handler
export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "salonId is required in path parameters",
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

    // Validation
    if (!data.name || data.name.length > 24) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Name is required (max 24 chars)" }),
      };
    }

    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "A valid email is required" }),
      };
    }

    if (!data.cell || !/^\+\d{11,15}$/.test(data.cell)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Cell must be in format +14165551234" }),
      };
    }

    if (!["admin", "manager", "staff"].includes(data.role)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Role must be one of: admin | manager | staff",
        }),
      };
    }

    // 🔍 Check if salon exists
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

    // 🔍 Check email uniqueness within the same salon
    const emailCheck = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "salonId = :salonId",
      FilterExpression: "email = :email",
      ExpressionAttributeValues: {
        ":salonId": salonId,
        ":email": data.email,
      },
    });

    const emailResult = await client.send(emailCheck);
    if (emailResult.Items && emailResult.Items.length > 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: `Email '${data.email}' already exists for this salon`,
        }),
      };
    }

    // Generate staffMemberId (max 20 chars, alphanumeric)
    const staffMemberId = nanoid(10);

    // Build staff member item
    const staffMemberItem = {
      salonId,
      staffMemberId,
      name: data.name,
      email: data.email,
      cell: data.cell,
      role: data.role,
    };

    // Save staff member in StaffMember table
    const putCommand = new PutCommand({
      TableName: TABLE_NAME,
      Item: staffMemberItem,
      ConditionExpression: "attribute_not_exists(staffMemberId)", // prevent overwrites
    });

    await client.send(putCommand);

    return {
      statusCode: 201,
      body: JSON.stringify({
        message: "Staff member created successfully",
        staffMember: staffMemberItem,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
