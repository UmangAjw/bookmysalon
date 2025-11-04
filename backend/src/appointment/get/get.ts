import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { QueryCommand, ScanCommand, GetCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});

const TABLE_NAME = "Appointment";
const SALON_TABLE = "Salon";
const STAFF_TABLE = "StaffMember";

// ---- Lambda handler ----
export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;
    const appointmentId = event.pathParameters?.appointmentId;
    const date = event.queryStringParameters?.date;
    const staffMemberId = event.queryStringParameters?.staffMemberId;

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "salonId is required in path parameters",
        }),
      };
    }

    // 🔍 Validate salon exists
    const salonCheck = new GetCommand({
      TableName: SALON_TABLE,
      Key: { salonId },
    });
    const salonResult = await client.send(salonCheck);
    if (!salonResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Salon with id '${salonId}' does not exist`,
        }),
      };
    }

    // ✅ --- CASE 0: fetch a specific appointment by salonId + appointmentId ---
    if (appointmentId) {
      const appointmentCmd = new GetCommand({
        TableName: TABLE_NAME,
        Key: { salonId, appointmentId },
      });

      const appointmentRes = await client.send(appointmentCmd);

      if (!appointmentRes.Item) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `Appointment '${appointmentId}' not found for salon '${salonId}'`,
          }),
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify({ appointment: appointmentRes.Item }),
      };
    }

    // --- CASE 1: staffMemberId filter ---
    if (staffMemberId) {
      // check staff member exists
      const staffCheck = new GetCommand({
        TableName: STAFF_TABLE,
        Key: { salonId, staffMemberId },
      });
      const staffRes = await client.send(staffCheck);
      if (!staffRes.Item) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `Staff member '${staffMemberId}' not found in salon '${salonId}'`,
          }),
        };
      }

      const query = new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: "staffMemberId-index",
        KeyConditionExpression: "staffMemberId = :sid",
        ExpressionAttributeValues: {
          ":sid": staffMemberId,
        },
        ...(date && {
          FilterExpression: "#d = :d",
          ExpressionAttributeNames: { "#d": "date" },
          ExpressionAttributeValues: {
            ":sid": staffMemberId,
            ":d": date,
          },
        }),
      });

      const result = await client.send(query);
      return {
        statusCode: 200,
        body: JSON.stringify({ appointments: result.Items ?? [] }),
      };
    }

    // --- CASE 2: filter by salonid and date only ---
    if (date) {
      const scan = new ScanCommand({
        TableName: TABLE_NAME,
        FilterExpression: "salonId = :sid AND #d = :d",
        ExpressionAttributeValues: {
          ":sid": salonId,
          ":d": date,
        },
        ExpressionAttributeNames: { "#d": "date" },
      });

      const result = await client.send(scan);
      return {
        statusCode: 200,
        body: JSON.stringify({ appointments: result.Items ?? [] }),
      };
    }

    // --- CASE 3: all appointments for salonId ---
    const queryAll = new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "salonId = :sid",
      ExpressionAttributeValues: {
        ":sid": salonId,
      },
    });

    const result = await client.send(queryAll);
    return {
      statusCode: 200,
      body: JSON.stringify({ appointments: result.Items ?? [] }),
    };
  } catch (err) {
    console.error("Error fetching appointments:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
