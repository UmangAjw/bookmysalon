import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import ServiceForm from "../components/serviceForm";
import { createService } from "../api/serviceApi";

const AddService: React.FC = () => {
  const { salonId } = useParams<{ salonId: string }>();

  const navigate = useNavigate();

  const handleSubmit = async (data: any) => {
    if (!salonId) return;
    await createService(salonId, data);
    navigate(`/staff/${salonId}`);
  };

  return <ServiceForm onSubmit={handleSubmit} />;
};

export default AddService;
