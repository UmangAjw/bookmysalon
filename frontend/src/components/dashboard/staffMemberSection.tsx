import React from "react";
import {
  Paper,
  Typography,
  Box,
  Button,
  IconButton,
  Tooltip,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import type { StaffMemberInput } from "../../types/staffMember";

interface Props {
  staff: StaffMemberInput[];
  onEdit: (s: StaffMemberInput) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  currentUserEmail: string | null;
}

const StaffSection: React.FC<Props> = ({
  staff,
  onEdit,
  onDelete,
  onAdd,
  currentUserEmail,
}) => (
  <Paper sx={{ p: 3 }}>
    <Box display="flex" justifyContent="space-between" alignItems="center">
      <Typography variant="h5">Staff Members</Typography>
      <Button variant="contained" onClick={onAdd}>
        + Add Staff
      </Button>
    </Box>

    {staff.length > 0 ? (
      staff.map((s) => (
        <Box
          key={s.staffMemberId}
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 1,
          }}
        >
          <Box>
            <Typography>
              <strong>{s.name}</strong> ({s.role})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              📧 {s.email} | 📱 {s.cell}
            </Typography>
          </Box>
          <Box>
            <Tooltip title="Edit">
              <IconButton
                size="small"
                color="primary"
                onClick={() => onEdit(s)}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Delete">
              <IconButton
                size="small"
                color="error"
                onClick={() => onDelete(s.staffMemberId)}
                disabled={s.email === currentUserEmail}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      ))
    ) : (
      <Typography>No staff members available.</Typography>
    )}
  </Paper>
);

export default StaffSection;
