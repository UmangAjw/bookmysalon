import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "StaffSchedule";
const STAFF_TABLE = "StaffMember";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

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
            "salonId, staffMemberId, and date are required in path parameters",
        }),
      };
    }

    // ------------------ Check if salon exists ------------------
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

    // ------------------ Check if staff member exists ------------------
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
          error: `Staff member '${staffMemberId}' not found in salon '${salonId}'`,
        }),
      };
    }

    // ------------------ Check if schedule exists ------------------
    const sortKey = `${date}#${staffMemberId}`;
    const scheduleCheck = await client.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          salonId,
          "date#staffMemberId": sortKey,
        },
      })
    );

    if (!scheduleCheck.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Schedule for staff '${staffMemberId}' on '${date}' not found`,
        }),
      };
    }

    // ------------------ Delete schedule ------------------
    await client.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: {
          salonId,
          "date#staffMemberId": sortKey,
        },
      })
    );

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Schedule for staff '${staffMemberId}' on '${date}' deleted successfully`,
      }),
    };
  } catch (err) {
    console.error("Error deleting schedule:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
