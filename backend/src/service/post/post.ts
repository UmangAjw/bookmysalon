import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { nanoid } from "nanoid";

const TABLE_NAME = "Service";
const SALON_TABLE = "Salon";
const client = new DynamoDBClient({});

// Interfaces
interface ServiceInput {
  name: string;
  duration: number;
  price: number;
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

    const data: ServiceInput = JSON.parse(event.body);

    // Validation
    if (!data.name || data.name.length > 24) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Name is required (max 24 chars)" }),
      };
    }

    if (typeof data.duration !== "number" || data.duration <= 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Duration must be a positive number (minutes)",
        }),
      };
    }

    if (typeof data.price !== "number" || data.price <= 0) {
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

    // Generate a 10-char alphanumeric serviceId
    const serviceId = nanoid(10);

    // Build service item
    const serviceItem = {
      salonId,
      serviceId,
      name: data.name,
      duration: data.duration,
      price: data.price,
    };

    // Save service in Service table
    const putCommand = new PutCommand({
      TableName: TABLE_NAME,
      Item: serviceItem,
      ConditionExpression: "attribute_not_exists(serviceId)", // prevent overwrites
    });

    await client.send(putCommand);

    return {
      statusCode: 201,
      body: JSON.stringify({
        message: "Service created successfully",
        service: serviceItem,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
