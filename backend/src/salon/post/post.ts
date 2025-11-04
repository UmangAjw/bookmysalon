import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";

interface Address {
  streetNumber: string;
  unit?: string;
  streetName: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
}

interface BusinessHours {
  open?: string;
  close?: string;
  closed?: boolean;
}

interface ServiceInput {
  name: string;
  address: Address;
  businessHours: Record<string, BusinessHours>;
}

const TABLE_NAME = "Salon";
const client = new DynamoDBClient({});

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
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

    const addr = data.address;
    if (
      !addr ||
      !addr.streetNumber ||
      !addr.streetName ||
      !addr.city ||
      !addr.province ||
      !addr.postalCode ||
      !addr.country
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Complete address is required" }),
      };
    }

    if (!data.businessHours || typeof data.businessHours !== "object") {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Business hours are required" }),
      };
    }

    // Generate salonId
    const salonId = uuidv4();

    // Prepare item for DynamoDB
    const item = {
      salonId,
      name: data.name,
      address: addr,
      businessHours: data.businessHours,
    };

    // Put item in DynamoDB
    const putCommand = new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
      ConditionExpression: "attribute_not_exists(salonId)", // prevent overwriting
    });

    await client.send(putCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Service created successfully",
        salonId,
        service: item,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
