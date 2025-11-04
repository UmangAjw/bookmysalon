import React from "react";
import { Box, Typography, Button } from "@mui/material";
import type { StaffScheduleInput } from "../types/staffSchedule";

interface ScheduleBlockProps {
  schedule: StaffScheduleInput & {
    topPercent: number;
    heightPercent: number;
    leftPercent: number;
    widthPercent: number;
    staffName?: string;
  };
  onEdit: (sched: StaffScheduleInput) => void;
  onDelete: (sched: StaffScheduleInput) => void;
}

const ScheduleBlock: React.FC<ScheduleBlockProps> = ({
  schedule,
  onEdit,
  onDelete,
}) => {
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(schedule);
  };

  return (
    <Box
      sx={{
        position: "absolute",
        top: `${schedule.topPercent}%`,
        height: `${schedule.heightPercent}%`,
        left: `${schedule.leftPercent}%`,
        width: `${schedule.widthPercent}%`,
        bgcolor: "primary.main",
        color: "white",
        borderRadius: 1,
        px: 1,
        py: 0.5,
        fontSize: 12,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflow: "hidden",
        // border: "1px solid black",
      }}
      onClick={() => onEdit(schedule)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          onEdit(schedule);
        }
      }}
    >
      <Typography noWrap sx={{ fontWeight: 600 }}>
        {schedule.staffName}
      </Typography>

      <Typography noWrap sx={{ fontSize: 11 }}>
        {schedule.startTime} - {schedule.endTime}
      </Typography>

      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 0.5 }}>
        <Button
          size="small"
          sx={{
            bgcolor: "error.main",
            color: "white",
            "&:hover": { bgcolor: "error.dark" },
            minWidth: 0,
            px: 1,
            py: 0.25,
            fontSize: 11,
          }}
          onClick={handleDeleteClick}
        >
          Delete
        </Button>
      </Box>
    </Box>
  );
};

export default ScheduleBlock;
