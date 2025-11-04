import React, { useEffect } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import { useSalon } from "../context/salonContext";

export const AuthCheck: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { clearSalon } = useSalon();

  useEffect(() => {
    const verifySession = async () => {
      try {
        const session = await fetchAuthSession();
        if (!session?.tokens?.idToken) {
          clearSalon();
        }
      } catch {
        clearSalon();
      }
    };
    verifySession();
  }, [clearSalon]);

  return <>{children}</>;
};
