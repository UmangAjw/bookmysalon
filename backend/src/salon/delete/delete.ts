import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand } from "@aws-sdk/lib-dynamodb";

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
        body: JSON.stringify({ error: "Salon ID is required" }),
      };
    }

    const deleteCommand = new DeleteCommand({
      TableName: TABLE_NAME,
      Key: { salonId },
      ConditionExpression: "attribute_exists(salonId)", // ensures the salon exists
    });

    await client.send(deleteCommand);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: `Salon with id '${salonId}' deleted successfully`,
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
