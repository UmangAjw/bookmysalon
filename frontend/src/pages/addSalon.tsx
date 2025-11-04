import React from "react";
import SalonForm from "../components/salonForm";

const AddSalon: React.FC = () => {
  const handleFormChange = () => {
    // handle form changes if needed later
  };

  return <SalonForm onChange={handleFormChange} />;
};

export default AddSalon;
