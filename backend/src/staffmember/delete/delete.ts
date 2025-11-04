import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffMember";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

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

    // 🔍 Check if staff member exists
    const staffCheck = new GetCommand({
      TableName: TABLE_NAME,
      Key: { salonId, staffMemberId },
    });

    const staffResult = await client.send(staffCheck);

    if (!staffResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Staff member with id '${staffMemberId}' doesn't exist`,
        }),
      };
    }

    // 🗑️ Delete staff member
    const deleteCommand = new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { salonId, staffMemberId },
    });

    await client.send(deleteCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Staff member '${staffMemberId}' deleted successfully`,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
