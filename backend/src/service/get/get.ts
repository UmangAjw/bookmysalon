import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

const SERVICE_TABLE = "Service";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const pathParams = event.pathParameters || {};
    const salonId = pathParams.salonId;
    const serviceId = pathParams.serviceId; // optional

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "salonId is required in path parameters",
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

    // If serviceId is provided -> get specific service
    if (serviceId) {
      const getService = new GetCommand({
        TableName: SERVICE_TABLE,
        Key: { salonId, serviceId },
      });

      const serviceResult = await client.send(getService);

      if (!serviceResult.Item) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `Service with id '${serviceId}' doesn't exist`,
          }),
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify(serviceResult.Item),
      };
    }

    // Otherwise -> get all services for this salon
    const queryServices = new QueryCommand({
      TableName: SERVICE_TABLE,
      KeyConditionExpression: "salonId = :sid",
      ExpressionAttributeValues: {
        ":sid": salonId,
      },
    });

    const servicesResult = await client.send(queryServices);

    return {
      statusCode: 200,
      body: JSON.stringify({ services: servicesResult.Items || [] }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
