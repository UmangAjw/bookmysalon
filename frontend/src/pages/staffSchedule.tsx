// src/pages/staffSchedule.tsx
import React, { useState, useEffect } from "react";
import {
  Grid,
  Box,
  Typography,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useSalon } from "../context/salonContext";
import {
  getSchedulesByDate,
  deleteStaffSchedule,
  createStaffSchedule,
  updateStaffSchedule,
} from "../api/staffScheduleApi";
import { getAllStaffMembers } from "../api/staffMemberApi";
import type { StaffScheduleInput, Status } from "../types/staffSchedule";
import type { StaffMemberInput } from "../types/staffMember";
import ConfirmDeleteDialog from "../components/dashboard/confirmDeleteDialog";
import ScheduleBlock from "../components/ScheduleBlock";

// timeline constants
const TIMELINE_START = 8;
const TIMELINE_END = 22;
const TOTAL_LINES = (TIMELINE_END - TIMELINE_START) * 2;
const LINE_TIMES = Array.from({ length: TOTAL_LINES + 1 }, (_, i) => {
  const hour = TIMELINE_START + Math.floor(i / 2);
  const minute = i % 2 === 0 ? 0 : 30;
  return { hour, minute };
});

// helper
const hhmmToMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

// ---------------- ScheduleDialog ----------------
interface ScheduleDialogProps {
  salonId: string | null;
  open: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<StaffScheduleInput, "salonId" | "date#staffMemberId">
  ) => Promise<void>;
  onEdit: (
    staffMemberId: string,
    date: string,
    data: Partial<
      Omit<StaffScheduleInput, "salonId" | "staffMemberId" | "date">
    >
  ) => Promise<void>;
  defaultDate: string;
  staffList: { id: string; name?: string }[];
  initialData?: Partial<StaffScheduleInput> & { isEdit?: boolean };
}

const ScheduleDialog: React.FC<ScheduleDialogProps> = ({
  open,
  onClose,
  onSave,
  onEdit,
  defaultDate,
  staffList,
  initialData,
}) => {
  const [form, setForm] = useState({
    staffMemberId: initialData?.staffMemberId ?? staffList?.[0]?.id ?? "",
    startTime: initialData?.startTime ?? "09:00",
    endTime: initialData?.endTime ?? "17:00",
    status: initialData?.status ?? ("available" as Status),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      staffMemberId: initialData?.staffMemberId ?? staffList?.[0]?.id ?? "",
      startTime: initialData?.startTime ?? "09:00",
      endTime: initialData?.endTime ?? "17:00",
      status: initialData?.status ?? "available",
    });
    setError(null);
  }, [initialData, staffList, open]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setError(null);
  };

  const handleSave = async () => {
    if (!form.staffMemberId || !form.startTime || !form.endTime) {
      setError("Please fill all required fields.");
      return;
    }
    if (form.startTime >= form.endTime) {
      setError("Start time must be earlier than end time.");
      return;
    }

    setLoading(true);
    try {
      if (initialData?.isEdit) {
        await onEdit(initialData.staffMemberId!, defaultDate, {
          startTime: form.startTime,
          endTime: form.endTime,
          status: form.status,
        });
      } else {
        await onSave({
          staffMemberId: form.staffMemberId,
          date: defaultDate,
          startTime: form.startTime,
          endTime: form.endTime,
          status: form.status,
        });
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError("Failed to save schedule.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {initialData?.isEdit ? "Edit Staff Schedule" : "Add Staff Schedule"}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            select
            name="staffMemberId"
            label="Staff Member"
            value={form.staffMemberId}
            onChange={handleChange}
            fullWidth
          >
            {staffList.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name ?? s.id}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            name="startTime"
            label="Start Time"
            type="time"
            value={form.startTime}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
            fullWidth
          />
          <TextField
            name="endTime"
            label="End Time"
            type="time"
            value={form.endTime}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
            fullWidth
          />

          <TextField
            name="status"
            label="Status"
            select
            value={form.status}
            onChange={handleChange}
            fullWidth
          >
            <MenuItem value="available">available</MenuItem>
            <MenuItem value="booked">booked</MenuItem>
            <MenuItem value="off">off</MenuItem>
          </TextField>

          {error && (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={loading}>
          {loading ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ---------------- Main Page ----------------
const StaffSchedulePage: React.FC = () => {
  const { salonId } = useSalon();
  const [date, setDate] = useState<Date | null>(new Date());
  const [schedules, setSchedules] = useState<StaffScheduleInput[]>([]);
  const [loading, setLoading] = useState(true);

  const [staffList, setStaffList] = useState<{ id: string; name?: string }[]>(
    []
  );
  const [staffMap, setStaffMap] = useState<Record<string, string>>({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    schedule?: StaffScheduleInput;
  }>({ open: false });
  const [addOpen, setAddOpen] = useState(false);
  const [editSchedule, setEditSchedule] = useState<
    (StaffScheduleInput & { isEdit?: boolean }) | null
  >(null);

  // fetch schedules
  const fetchSchedules = async (dateStr: string) => {
    setLoading(true);
    try {
      const res = await getSchedulesByDate(salonId!, dateStr);
      const schedulesArray: StaffScheduleInput[] = Array.isArray(res.data)
        ? res.data
        : res.data?.schedules ?? [];
      setSchedules(Array.isArray(schedulesArray) ? schedulesArray : []);
    } catch (err) {
      console.error(err);
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  // fetch staff list
  const fetchStaff = async () => {
    if (!salonId) return;
    try {
      const res = await getAllStaffMembers(salonId);
      const staffArray: StaffMemberInput[] = Array.isArray(res.data)
        ? res.data
        : res.data ?? [];
      const list = staffArray
        .map((s) => ({ id: s.staffMemberId ?? "", name: s.name }))
        .filter(Boolean);
      setStaffList(list);
      const map: Record<string, string> = {};
      list.forEach((s) => {
        if (s.id) map[s.id] = s.name ?? s.id;
      });
      setStaffMap(map);
    } catch (err) {
      console.error(err);
      setStaffList([]);
      setStaffMap({});
    }
  };

  useEffect(() => {
    fetchStaff();
  }, [salonId]);

  useEffect(() => {
    if (date && salonId) {
      const dateStr = date.toISOString().split("T")[0];
      fetchSchedules(dateStr);
    }
  }, [date, salonId]);

  // ---------- compute positions ----------
  const computePositions = (list: StaffScheduleInput[] = []) => {
    if (list.length === 0) return [];

    type Item = StaffScheduleInput & {
      startMin: number;
      endMin: number;
      idx: number;
    };
    const items: Item[] = list.map((s, idx) => ({
      ...s,
      startMin: hhmmToMinutes(s.startTime),
      endMin: hhmmToMinutes(s.endTime),
      idx,
    }));

    const n = items.length;
    const adj: number[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = items[i],
          b = items[j];
        if (a.startMin < b.endMin && a.endMin > b.startMin) {
          adj[i].push(j);
          adj[j].push(i);
        }
      }
    }

    const visited = new Array(n).fill(false);
    const groups: number[][] = [];
    for (let i = 0; i < n; i++) {
      if (visited[i]) continue;
      const stack = [i],
        comp: number[] = [];
      visited[i] = true;
      while (stack.length) {
        const v = stack.pop()!;
        comp.push(v);
        for (const nb of adj[v])
          if (!visited[nb]) {
            visited[nb] = true;
            stack.push(nb);
          }
      }
      groups.push(comp);
    }

    const positioned: Array<
      StaffScheduleInput & {
        topPercent: number;
        heightPercent: number;
        leftPercent: number;
        widthPercent: number;
        staffName?: string;
      }
    > = [];
    const timelineMinutes = (TIMELINE_END - TIMELINE_START) * 60;

    for (const comp of groups) {
      const groupItems = comp
        .map((i) => items[i])
        .sort(
          (a, b) =>
            a.startMin - b.startMin ||
            a.endMin - a.startMin - (b.endMin - b.startMin)
        );
      const columnsEnd: number[] = [];
      const assignment = new Map<number, number>();
      for (const it of groupItems) {
        let placedCol = columnsEnd.findIndex((end) => end <= it.startMin);
        if (placedCol === -1) {
          placedCol = columnsEnd.length;
          columnsEnd.push(it.endMin);
        } else columnsEnd[placedCol] = it.endMin;
        assignment.set(it.idx, placedCol);
      }
      const totalCols = Math.max(1, columnsEnd.length);
      for (const idx of comp) {
        const it = items[idx];
        const colIndex = assignment.get(idx) ?? 0;
        const topPercent =
          ((it.startMin - TIMELINE_START * 60) / timelineMinutes) * 100;
        const heightPercent =
          ((it.endMin - it.startMin) / timelineMinutes) * 100;
        const gap = 2;
        const widthPercent =
          100 / totalCols - (gap * (totalCols - 1)) / totalCols;
        const leftPercent = colIndex * (widthPercent + gap);
        positioned.push({
          ...it,
          topPercent,
          heightPercent,
          leftPercent,
          widthPercent,
          staffName: staffMap[it.staffMemberId],
        });
      }
    }
    return positioned;
  };

  const positionedSchedules = computePositions(schedules);

  // ---------------- Actions ----------------
  const handleDelete = (sched: StaffScheduleInput) =>
    setDeleteDialog({ open: true, schedule: sched });
  const handleConfirmDelete = async () => {
    if (!deleteDialog.schedule || !salonId) return;
    try {
      await deleteStaffSchedule(
        salonId,
        deleteDialog.schedule.staffMemberId,
        deleteDialog.schedule.date
      );
      if (date) await fetchSchedules(date.toISOString().split("T")[0]);
    } catch (err) {
      console.error(err);
    } finally {
      setDeleteDialog({ open: false });
    }
  };

  const handleAddSchedule = async (
    data: Omit<StaffScheduleInput, "salonId" | "date#staffMemberId">
  ) => {
    if (!salonId) return;
    try {
      await createStaffSchedule(salonId, data);
      if (date) await fetchSchedules(date.toISOString().split("T")[0]);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  const handleUpdateStaffSchedule = async (
    staffMemberId: string,
    dateStr: string,
    data: Partial<
      Omit<StaffScheduleInput, "salonId" | "staffMemberId" | "date">
    >
  ) => {
    if (!salonId) return;
    try {
      await updateStaffSchedule(salonId, staffMemberId, dateStr, data);
      if (date) await fetchSchedules(date.toISOString().split("T")[0]);
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  return (
    <Grid
      container
      spacing={3}
      direction="column"
      sx={{ maxWidth: 1000, mx: "auto", mt: 4 }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <DatePicker
          label="Select Date"
          value={date}
          onChange={(d) => setDate(d && "toDate" in d ? d.toDate() : null)}
          slotProps={{ textField: { sx: { width: 300 } } }}
        />
        <Button variant="contained" onClick={() => setAddOpen(true)}>
          + Add Schedule
        </Button>
      </Box>

      <Box sx={{ display: "flex", mt: 3 }}>
        <Box sx={{ width: 60, borderRight: "1px solid #ccc" }}>
          {LINE_TIMES.map(({ hour, minute }, i) => (
            <Box
              key={i}
              sx={{
                height: 30,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                pr: 1,
                fontSize: 10,
                color: minute === 0 ? "text.secondary" : "#aaa",
              }}
            >
              {minute === 0 ? `${hour}:00` : ""}
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            position: "relative",
            flex: 1,
            border: "1px solid #ccc",
            height: TOTAL_LINES * 30,
            bgcolor: "#f9f9f9",
          }}
        >
          {LINE_TIMES.map((_, idx) => (
            <Box
              key={idx}
              sx={{
                position: "absolute",
                top: `${(idx * 100) / TOTAL_LINES}%`,
                left: 0,
                right: 0,
                borderTop: "1px solid #e0e0e0",
              }}
            />
          ))}

          {loading ? (
            <Box
              sx={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
              }}
            >
              <CircularProgress />
            </Box>
          ) : positionedSchedules.length === 0 ? (
            <Typography
              sx={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                color: "text.secondary",
              }}
            >
              No schedules for this date
            </Typography>
          ) : (
            positionedSchedules.map((sched) => (
              <ScheduleBlock
                key={`${sched.staffMemberId}-${sched.date}-${sched.startTime}`}
                schedule={sched}
                onEdit={(s) => setEditSchedule({ ...s, isEdit: true })}
                onDelete={handleDelete}
              />
            ))
          )}
        </Box>
      </Box>

      <ConfirmDeleteDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false })}
        onConfirm={handleConfirmDelete}
        message={`Delete schedule for ${
          deleteDialog.schedule
            ? staffMap[deleteDialog.schedule.staffMemberId] ??
              deleteDialog.schedule.staffMemberId
            : ""
        } (${deleteDialog.schedule?.startTime} - ${
          deleteDialog.schedule?.endTime
        })?`}
      />

      {date && (
        <ScheduleDialog
          salonId={salonId}
          open={addOpen || !!editSchedule}
          onClose={() => {
            setAddOpen(false);
            setEditSchedule(null);
          }}
          onSave={handleAddSchedule}
          onEdit={handleUpdateStaffSchedule}
          defaultDate={editSchedule?.date ?? date.toISOString().split("T")[0]}
          staffList={staffList}
          initialData={editSchedule ?? undefined}
        />
      )}
    </Grid>
  );
};

export default StaffSchedulePage;
