import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import StaffMemberForm from "../components/staffMemberForm";
import { createStaffMember } from "../api/staffMemberApi";

const AddStaffMember: React.FC = () => {
  const { salonId } = useParams<{ salonId: string }>();
  const navigate = useNavigate();

  const handleSubmit = async (data: any) => {
    if (!salonId) return;
    await createStaffMember(salonId, data);
    navigate(`/dashboard/${salonId}`);
  };

  return <StaffMemberForm onSubmit={handleSubmit} />;
};

export default AddStaffMember;
