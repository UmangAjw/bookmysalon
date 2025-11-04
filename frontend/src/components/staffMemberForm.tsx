import React, { useState } from "react";
import { TextField, Button, Grid, Typography, MenuItem } from "@mui/material";
import type { StaffMemberInput, Role } from "../types/staffMember";

interface StaffMemberFormProps {
  initialData?: Partial<StaffMemberInput>;
  onSubmit: (
    data: Omit<StaffMemberInput, "staffMemberId" | "salonId">
  ) => Promise<void>;
}

const roles: Role[] = ["admin", "manager", "staff"];

const StaffMemberForm: React.FC<StaffMemberFormProps> = ({
  initialData,
  onSubmit,
}) => {
  const [name, setName] = useState(initialData?.name || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [cell, setCell] = useState(initialData?.cell || "");
  const [role, setRole] = useState<Role>(initialData?.role || "staff");

  const handleSubmit = async () => {
    await onSubmit({ name, email, cell, role });
  };

  return (
    <Grid container spacing={2} direction="column" maxWidth={500}>
      <Typography variant="h5">Staff Member Details</Typography>
      <TextField
        label="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        fullWidth
      />
      <TextField
        label="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        fullWidth
      />
      <TextField
        label="Cell"
        value={cell}
        onChange={(e) => setCell(e.target.value)}
        fullWidth
      />
      <TextField
        select
        label="Role"
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
        fullWidth
      >
        {roles.map((r) => (
          <MenuItem key={r} value={r}>
            {r}
          </MenuItem>
        ))}
      </TextField>
      <Button variant="contained" onClick={handleSubmit}>
        Save Staff Member
      </Button>
    </Grid>
  );
};

export default StaffMemberForm;
