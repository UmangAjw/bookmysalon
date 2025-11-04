import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUser } from "aws-amplify/auth";

export const useAuthRedirect = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkUser = async () => {
      try {
        await getCurrentUser(); // throws if no user is signed in
        navigate("/dashboard"); // redirect if logged in
      } catch {
        // user not signed in → stay on page
      }
    };
    checkUser();
  }, [navigate]);
};
