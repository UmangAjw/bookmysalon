import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";

const SERVICE_TABLE = "Service";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const pathParams = event.pathParameters || {};
    const salonId = pathParams.salonId;
    const serviceId = pathParams.serviceId;

    if (!salonId || !serviceId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Both salonId and serviceId are required in path parameters",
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

    // 🔍 Check if service exists
    const serviceCheck = new GetCommand({
      TableName: SERVICE_TABLE,
      Key: { salonId, serviceId },
    });
    const serviceResult = await client.send(serviceCheck);
    if (!serviceResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Service with id '${serviceId}' doesn't exist`,
        }),
      };
    }

    // Delete service
    const deleteCommand = new DeleteCommand({
      TableName: SERVICE_TABLE,
      Key: { salonId, serviceId },
    });

    await client.send(deleteCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Service deleted successfully" }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
