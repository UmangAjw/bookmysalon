import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GetCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";

const TABLE_NAME = "Salon";
const client = new DynamoDBClient({});

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.id;

    if (salonId) {
      // ---------- GET /salon/{id} ----------
      const getCommand = new GetCommand({
        TableName: TABLE_NAME,
        Key: { salonId },
      });

      const result = await client.send(getCommand);

      if (!result.Item) {
        return {
          statusCode: 404,
          body: JSON.stringify({
            error: `Salon with id '${salonId}' doesn't exist`,
          }),
        };
      }

      return {
        statusCode: 200,
        body: JSON.stringify(result.Item),
      };
    } else {
      // ---------- GET /salon ----------
      const scanCommand = new ScanCommand({
        TableName: TABLE_NAME,
      });

      const result = await client.send(scanCommand);

      return {
        statusCode: 200,
        body: JSON.stringify(result.Items ?? []),
      };
    }
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: (err as Error).message,
      }),
    };
  }
};
