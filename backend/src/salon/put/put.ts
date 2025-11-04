import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { UpdateCommand } from "@aws-sdk/lib-dynamodb";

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
  name?: string;
  address?: Address;
  businessHours?: Record<string, BusinessHours>;
}

const TABLE_NAME = "Salon";
const client = new DynamoDBClient({});

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.id;
    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing salonId in path parameters" }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data: ServiceInput = JSON.parse(event.body);

    if (!data.name && !data.address && !data.businessHours) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Nothing to update" }),
      };
    }

    // Build update expression dynamically
    const updateExpressions: string[] = [];
    const expressionAttributeValues: Record<string, any> = {};
    const expressionAttributeNames: Record<string, string> = {};

    if (data.name) {
      updateExpressions.push("#name = :name");
      expressionAttributeValues[":name"] = data.name;
      expressionAttributeNames["#name"] = "name";
    }

    if (data.address) {
      updateExpressions.push("#address = :address");
      expressionAttributeValues[":address"] = data.address;
      expressionAttributeNames["#address"] = "address";
    }

    if (data.businessHours) {
      updateExpressions.push("#businessHours = :businessHours");
      expressionAttributeValues[":businessHours"] = data.businessHours;
      expressionAttributeNames["#businessHours"] = "businessHours";
    }

    const updateCommand = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { salonId },
      UpdateExpression: "SET " + updateExpressions.join(", "),
      ExpressionAttributeValues: expressionAttributeValues,
      ExpressionAttributeNames: expressionAttributeNames,
      ConditionExpression: "attribute_exists(salonId)", // ensures the salon exists
      ReturnValues: "ALL_NEW",
    });

    const result = await client.send(updateCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Salon updated successfully",
        salon: result.Attributes,
      }),
    };
  } catch (err: any) {
    if (err.name === "ConditionalCheckFailedException") {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Salon with id '${event.pathParameters?.id}' doesn't exist`,
        }),
      };
    }
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
