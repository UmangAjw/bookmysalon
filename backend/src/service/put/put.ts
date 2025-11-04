import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const SERVICE_TABLE = "Service";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

// Interfaces
interface ServiceUpdateInput {
  name?: string;
  duration?: number;
  price?: number;
}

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

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data: ServiceUpdateInput = JSON.parse(event.body);

    // Validate input
    if (data.name && data.name.length > 24) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Name must be max 24 characters" }),
      };
    }

    if (
      data.duration !== undefined &&
      (typeof data.duration !== "number" || data.duration <= 0)
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Duration must be a positive number (minutes)",
        }),
      };
    }

    if (
      data.price !== undefined &&
      (typeof data.price !== "number" || data.price <= 0)
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Price must be a positive number (CAD)",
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

    // Build update expressions dynamically
    const updateExpressions: string[] = [];
    const expressionAttributeNames: Record<string, string> = {};
    const expressionAttributeValues: Record<string, any> = {};

    if (data.name !== undefined) {
      updateExpressions.push("#name = :name");
      expressionAttributeNames["#name"] = "name";
      expressionAttributeValues[":name"] = data.name;
    }

    if (data.duration !== undefined) {
      updateExpressions.push("#duration = :duration");
      expressionAttributeNames["#duration"] = "duration";
      expressionAttributeValues[":duration"] = data.duration;
    }

    if (data.price !== undefined) {
      updateExpressions.push("#price = :price");
      expressionAttributeNames["#price"] = "price";
      expressionAttributeValues[":price"] = data.price;
    }

    if (updateExpressions.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error:
            "At least one field (name, duration, price) must be provided to update",
        }),
      };
    }

    const updateCommand = new UpdateCommand({
      TableName: SERVICE_TABLE,
      Key: { salonId, serviceId },
      UpdateExpression: "SET " + updateExpressions.join(", "),
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValues: "ALL_NEW",
    });

    const updatedService = await client.send(updateCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Service updated successfully",
        service: updatedService.Attributes,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
