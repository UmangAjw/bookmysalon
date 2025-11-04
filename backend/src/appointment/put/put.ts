import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient, AttributeValue } from "@aws-sdk/client-dynamodb";
import {
  GetCommand,
  BatchGetCommand,
  UpdateCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});

const TABLE_NAME = "Appointment";
const SALON_TABLE = "Salon";
const STAFF_TABLE = "StaffMember";
const SERVICE_TABLE = "Service";
const STAFF_SCHEDULE_TABLE = "StaffSchedule";

// -------- Helpers --------

// 🕓 Add minutes to a time string
const addMinutesToTimeLocal = (time: string, minutesToAdd: number): string => {
  const [h, m] = time.split(":").map(Number);
  const total = (h ?? 0) * 60 + (m ?? 0) + minutesToAdd;
  const newH = Math.floor((total / 60) % 24);
  const newM = total % 60;
  return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
};

// 🕒 Check overlap between two time intervals
function hasOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

// 🕐 Compute available slots for the staff (industry-standard logic)
function computeAvailableSlots(
  scheduleStart: string,
  scheduleEnd: string,
  appointments: { startTime: string; endTime: string }[]
) {
  const sorted = appointments
    .map((a) => ({ start: a.startTime, end: a.endTime }))
    .sort((a, b) => a.start.localeCompare(b.start));

  const available: { start: string; end: string }[] = [];
  let lastEnd = scheduleStart;

  for (const appt of sorted) {
    // -- New --
    if (appt.start < scheduleStart || appt.end > scheduleEnd) {
      continue;
    }
    // -- -- --
    if (appt.start > lastEnd)
      available.push({ start: lastEnd, end: appt.start });
    if (appt.end > lastEnd) lastEnd = appt.end;
  }

  if (lastEnd < scheduleEnd)
    available.push({ start: lastEnd, end: scheduleEnd });
  return available;
}

// -------- Lambda Handler --------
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
            "Both salonId and appointmentId are required in path parameters.",
        }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data = JSON.parse(event.body);

    const editableFields = [
      "staffMemberId",
      "services",
      "date",
      "startTime",
      "clientName",
      "clientPhone",
    ];
    const updates: Record<string, any> = {};
    for (const field of editableFields) {
      if (data[field] !== undefined) updates[field] = data[field];
    }

    if (Object.keys(updates).length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "No editable fields provided." }),
      };
    }

    // ---- Validate salon ----
    const salonRes = await client.send(
      new GetCommand({ TableName: SALON_TABLE, Key: { salonId } })
    );
    if (!salonRes.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: `Salon '${salonId}' not found.` }),
      };
    }

    // ---- Validate appointment exists ----
    const existing = await client.send(
      new GetCommand({ TableName: TABLE_NAME, Key: { salonId, appointmentId } })
    );
    if (!existing.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: `Appointment not found.` }),
      };
    }

    const targetStaffId = updates.staffMemberId || existing.Item.staffMemberId;
    const targetDate = updates.date || existing.Item.date;
    const targetStart = updates.startTime || existing.Item.startTime;

    // ---- Validate staff ----
    const staffRes = await client.send(
      new GetCommand({
        TableName: STAFF_TABLE,
        Key: { salonId, staffMemberId: targetStaffId },
      })
    );
    if (!staffRes.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Staff member '${targetStaffId}' not found.`,
        }),
      };
    }

    // ---- Validate services ----
    let totalDuration = 0;
    let totalPrice = 0;
    const targetServices = updates.services || existing.Item.services;

    const batch = new BatchGetCommand({
      RequestItems: {
        [SERVICE_TABLE]: {
          Keys: targetServices.map((sid: string) => ({
            salonId,
            serviceId: sid,
          })),
        },
      },
    });

    const serviceResult = await client.send(batch);
    const foundServices = serviceResult.Responses?.[SERVICE_TABLE] ?? [];
    if (foundServices.length !== targetServices.length) {
      const missing = targetServices.filter(
        (s: string) => !foundServices.some((f: any) => f.serviceId === s)
      );
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: `Missing services: ${missing.join(", ")}`,
        }),
      };
    }

    totalDuration = foundServices.reduce(
      (acc, svc: any) => acc + (svc.duration ?? 0),
      0
    );
    totalPrice = foundServices.reduce(
      (acc, svc: any) => acc + (svc.price ?? 0),
      0
    );

    const endTime = addMinutesToTimeLocal(targetStart, totalDuration);

    // ---- Check staff schedule ----
    const scheduleRes = await client.send(
      new GetCommand({
        TableName: STAFF_SCHEDULE_TABLE,
        Key: {
          salonId,
          "date#staffMemberId": `${targetDate}#${targetStaffId}`,
        },
      })
    );

    if (!scheduleRes.Item || scheduleRes.Item.status !== "available") {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Staff is not available on this date.",
          availableSlots: [],
        }),
      };
    }

    const { startTime: scheduleStart, endTime: scheduleEnd } = scheduleRes.Item;

    // ---- Get existing appointments for this staff/date ----
    const existingRes = await client.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: "staffMemberId-index",
        // KeyConditionExpression: "salonId = :sid2",
        KeyConditionExpression: "staffMemberId = :sid AND #d = :d",
        // FilterExpression:
        //   "#d = :d AND staffMemberId = :sid AND appointmentId <> :aid",
        FilterExpression: "salonId = :sid2 AND appointmentId <> :aid",
        ExpressionAttributeNames: { "#d": "date" },
        ExpressionAttributeValues: {
          ":sid": targetStaffId,
          ":d": targetDate,
          ":sid2": salonId,
          ":aid": appointmentId,
        },
      })
    );

    const existingAppointments = (existingRes.Items ?? []) as {
      startTime: string;
      endTime: string;
    }[];

    // ---- Check is desired time falls out of schedule ----
    if (data.startTime < scheduleStart || endTime > scheduleEnd) {
      const availableSlots = computeAvailableSlots(
        scheduleStart,
        scheduleEnd,
        existingAppointments
      );

      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Staff is not available at the selected time.",
          availableSlots,
        }),
      };
    }

    // ---- Check for conflict ----
    const hasConflict = existingAppointments.some((a) =>
      hasOverlap(targetStart, endTime, a.startTime, a.endTime)
    );

    if (hasConflict) {
      const availableSlots = computeAvailableSlots(
        scheduleStart,
        scheduleEnd,
        existingAppointments
      );

      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Staff is not available at the selected time.",
          availableSlots,
        }),
      };
    }

    // ---- Build update payload ----
    updates.totalPrice = totalPrice;
    updates.endTime = endTime;
    updates.updatedAt = new Date().toISOString();

    const expNames: Record<string, string> = {};
    const expValues: Record<string, AttributeValue> = {};
    const updateExprs: string[] = [];

    Object.entries(updates).forEach(([k, v]) => {
      expNames[`#${k}`] = k;
      expValues[`:${k}`] = v as any;
      updateExprs.push(`#${k} = :${k}`);
    });

    const updateCmd = new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { salonId, appointmentId },
      UpdateExpression: "SET " + updateExprs.join(", "),
      ExpressionAttributeNames: expNames,
      ExpressionAttributeValues: expValues,
      ReturnValues: "ALL_NEW",
    });

    const result = await client.send(updateCmd);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: "Appointment updated successfully.",
        appointment: result.Attributes,
      }),
    };
  } catch (err) {
    console.error("Error updating appointment:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
