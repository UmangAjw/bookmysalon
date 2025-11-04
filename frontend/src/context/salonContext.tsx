import React, { createContext, useContext, useState, useEffect } from "react";
import { getSalonById } from "../api/salonApi";
import { getStaffMembersByEmail } from "../api/staffMemberApi";
import { getCurrentUser } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import type { Salon } from "../types/salon";
import type { ReactNode } from "react";

interface SalonContextType {
  salonId: string | null;
  salon: Salon | null;
  loading: boolean;
  setSalonId: (id: string | null) => void;
  refreshSalon: () => Promise<void>;
  clearSalon: () => void;
}

const SalonContext = createContext<SalonContextType | undefined>(undefined);

export const SalonProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [salonId, setSalonIdState] = useState<string | null>(() =>
    localStorage.getItem("salonId")
  );
  const [salon, setSalon] = useState<Salon | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Helper functions ---
  const setSalonId = (id: string | null) => {
    setSalonIdState(id);
    if (id) localStorage.setItem("salonId", id);
    else localStorage.removeItem("salonId");
  };

  const clearSalon = () => {
    setSalonIdState(null);
    setSalon(null);
    localStorage.removeItem("salonId");
  };

  const refreshSalon = async () => {
    if (!salonId) return;
    try {
      const response = await getSalonById(salonId);
      setSalon(response.data);
    } catch (error) {
      console.error("Failed to load salon:", error);
    }
  };

  // --- Main hydration logic ---
  const fetchAdminSalon = async () => {
    try {
      setLoading(true);

      // If we already have a stored salonId, just refresh
      if (salonId) {
        await refreshSalon();
        return;
      }

      // Fetch current user info from Cognito
      const user = await getCurrentUser().catch(() => null);
      const email = user?.signInDetails?.loginId;
      if (!email) return;

      // Fetch staff record by email (via GSI)
      const staffRes = await getStaffMembersByEmail(email);
      const adminRecord = staffRes.data;

      if (adminRecord?.salonId) {
        setSalonId(adminRecord.salonId);
      }
    } catch (err) {
      console.error("Failed to fetch admin salon:", err);
    } finally {
      setLoading(false);
    }
  };

  // --- On first load ---
  useEffect(() => {
    fetchAdminSalon();
  }, []);

  // --- Refresh when salonId changes ---
  useEffect(() => {
    if (salonId) refreshSalon();
    else setSalon(null);
  }, [salonId]);

  useEffect(() => {
    const unsubscribe = Hub.listen("auth", ({ payload }) => {
      if (payload.event === "signedIn") {
        console.log(
          "[SalonContext] Detected login event, rehydrating salon..."
        );
        fetchAdminSalon();
      } else if (payload.event === "signedOut") {
        console.log("[SalonContext] Detected logout event, clearing salon...");
        clearSalon();
      }
    });

    return unsubscribe;
  }, []);

  return (
    <SalonContext.Provider
      value={{ salonId, salon, loading, setSalonId, refreshSalon, clearSalon }}
    >
      {children}
    </SalonContext.Provider>
  );
};

// --- Hook export ---
export const useSalon = () => {
  const context = useContext(SalonContext);
  if (!context) throw new Error("useSalon must be used within a SalonProvider");
  return context;
};
