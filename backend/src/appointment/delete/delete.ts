import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";

const APPOINTMENT_TABLE = "Appointment";
const SALON_TABLE = "Salon";

const client = new DynamoDBClient({});

// -------------------- Handler --------------------
export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;
    const appointmentId = event.pathParameters?.appointmentId;

    if (!salonId || !appointmentId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error:
            "Both salonId and appointmentId are required in path parameters",
        }),
      };
    }

    // 🔍 1️⃣ Check if salon exists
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

    // 🔍 2️⃣ Check if appointment exists
    const appointmentCheck = new GetCommand({
      TableName: APPOINTMENT_TABLE,
      Key: { salonId, appointmentId },
    });

    const appointmentResult = await client.send(appointmentCheck);

    if (!appointmentResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Appointment with id '${appointmentId}' does not exist for salon '${salonId}'`,
        }),
      };
    }

    // 🗑️ 3️⃣ Delete appointment
    const deleteCommand = new DeleteCommand({
      TableName: APPOINTMENT_TABLE,
      Key: { salonId, appointmentId },
      ConditionExpression: "attribute_exists(appointmentId)", // Prevent deleting non-existent records
    });

    await client.send(deleteCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Appointment '${appointmentId}' deleted successfully`,
      }),
    };
  } catch (err) {
    console.error("Error deleting appointment:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: (err as Error).message || "Internal server error",
      }),
    };
  }
};
