import type { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  GetCommand,
  BatchGetCommand,
  QueryCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import { nanoid } from "nanoid";

const client = new DynamoDBClient({});

// Table names
const APPOINTMENT_TABLE = "Appointment";
const SALON_TABLE = "Salon";
const STAFF_TABLE = "StaffMember";
const SERVICE_TABLE = "Service";
const STAFF_SCHEDULE_TABLE = "StaffSchedule";

// ---- Types ----
interface AppointmentInput {
  staffMemberId: string;
  services: string[]; // list of serviceIds
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  clientName: string;
  clientPhone: string;
}

interface ServiceItem {
  duration: number;
  price?: number;
}

interface AppointmentItem {
  startTime: string;
  endTime: string;
}

// ---- Helpers ----
function addMinutesToTime(time: string, minutesToAdd: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (h ?? 0) * 60 + (m ?? 0) + minutesToAdd;
  const newH = Math.floor(total / 60)
    .toString()
    .padStart(2, "0");
  const newM = (total % 60).toString().padStart(2, "0");
  return `${newH}:${newM}`;
}

// 🕒 Check if two time ranges overlap
function hasOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
) {
  return aStart < bEnd && bStart < aEnd;
}

// 🕐 Compute available slots (industry-standard logic)
function computeAvailableSlots(
  scheduleStart: string,
  scheduleEnd: string,
  appointments: AppointmentItem[]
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
    if (appt.start > lastEnd) {
      available.push({ start: lastEnd, end: appt.start });
    }
    if (appt.end > lastEnd) {
      lastEnd = appt.end;
    }
  }

  if (lastEnd < scheduleEnd) {
    available.push({ start: lastEnd, end: scheduleEnd });
  }

  return available;
}

// ---- Handler ----
export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    const salonId = event.pathParameters?.salonId;

    if (!salonId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "salonId is required" }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing request body" }),
      };
    }

    const data: AppointmentInput = JSON.parse(event.body);

    // ---- Basic validation ----
    if (
      !data.staffMemberId ||
      !data.services?.length ||
      !data.date ||
      !data.startTime ||
      !data.clientName ||
      !data.clientPhone
    ) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error:
            "staffMemberId, services[], date, startTime, clientName, and clientPhone are required.",
        }),
      };
    }

    // Format validation
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Invalid date format (YYYY-MM-DD expected)",
        }),
      };
    }
    if (!/^\d{2}:\d{2}$/.test(data.startTime)) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          error: "Invalid startTime format (HH:mm expected)",
        }),
      };
    }

    // ---- Check salon exists ----
    const salonResult = await client.send(
      new GetCommand({ TableName: SALON_TABLE, Key: { salonId } })
    );
    if (!salonResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: `Salon '${salonId}' not found.` }),
      };
    }

    // ---- Check staff member exists ----
    const staffResult = await client.send(
      new GetCommand({
        TableName: STAFF_TABLE,
        Key: { salonId, staffMemberId: data.staffMemberId },
      })
    );
    if (!staffResult.Item) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Staff '${data.staffMemberId}' not found in salon.`,
        }),
      };
    }

    // ---- Validate services exist ----
    const batchCmd = new BatchGetCommand({
      RequestItems: {
        [SERVICE_TABLE]: {
          Keys: data.services.map((id) => ({ salonId, serviceId: id })),
        },
      },
    });
    const serviceResult = await client.send(batchCmd);
    const foundServices = serviceResult.Responses?.[SERVICE_TABLE] ?? [];

    if (foundServices.length !== data.services.length) {
      const missing = data.services.filter(
        (s) => !foundServices.some((f: any) => f.serviceId === s)
      );
      return {
        statusCode: 404,
        body: JSON.stringify({
          error: `Missing services: ${missing.join(", ")}`,
        }),
      };
    }

    // ---- Compute total duration & price ----
    const typedServices = foundServices as ServiceItem[];
    const totalDuration = typedServices.reduce(
      (acc, s) => acc + (s.duration ?? 0),
      0
    );
    const totalPrice = typedServices.reduce(
      (acc, s) => acc + (s.price ?? 0),
      0
    );
    const endTime = addMinutesToTime(data.startTime, totalDuration);

    // ---- Check staff schedule ----
    const scheduleRes = await client.send(
      new GetCommand({
        TableName: STAFF_SCHEDULE_TABLE,
        Key: {
          salonId,
          "date#staffMemberId": `${data.date}#${data.staffMemberId}`,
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

    const schedule = scheduleRes.Item;
    const scheduleStart = schedule.startTime;
    const scheduleEnd = schedule.endTime;

    // ---- Get existing appointments for this staff/date ----
    const existingRes = await client.send(
      new QueryCommand({
        TableName: APPOINTMENT_TABLE,
        IndexName: "staffMemberId-index",
        KeyConditionExpression: "staffMemberId = :sid AND #d = :d",
        FilterExpression: "salonId = :sid2",
        ExpressionAttributeNames: { "#d": "date" },
        ExpressionAttributeValues: {
          ":sid": data.staffMemberId,
          ":d": data.date,
          ":sid2": salonId,
        },
      })
    );

    const existingAppointments = (existingRes.Items ?? []) as AppointmentItem[];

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
      hasOverlap(data.startTime, endTime, a.startTime, a.endTime)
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

    // ---- Proceed to save appointment ----
    const appointmentId = nanoid(10);
    const now = new Date().toISOString();
    const item = {
      salonId,
      appointmentId,
      staffMemberId: data.staffMemberId,
      services: data.services,
      date: data.date,
      startTime: data.startTime,
      endTime,
      clientName: data.clientName,
      clientPhone: data.clientPhone,
      totalPrice,
      createdAt: now,
      updatedAt: now,
    };

    await client.send(
      new PutCommand({
        TableName: APPOINTMENT_TABLE,
        Item: item,
        ConditionExpression: "attribute_not_exists(appointmentId)",
      })
    );

    return {
      statusCode: 201,
      body: JSON.stringify({
        message: "Appointment created successfully.",
        appointment: item,
      }),
    };
  } catch (err) {
    console.error("Error creating appointment:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: (err as Error).message }),
    };
  }
};
