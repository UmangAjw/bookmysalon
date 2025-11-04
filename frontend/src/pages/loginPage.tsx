import React, { useState } from "react";
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
} from "@mui/material";
import {
  signIn,
  confirmSignUp,
  resendSignUpCode,
  fetchAuthSession,
} from "aws-amplify/auth";
import { useNavigate } from "react-router-dom";
import { useAuthRedirect } from "../hooks/useAuthRedirect";

const LoginPage: React.FC = () => {
  useAuthRedirect();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [stage, setStage] = useState<"login" | "confirm">("login");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  // --- LOGIN HANDLER ---
  const handleLogin = async () => {
    setError("");
    setInfoMessage("");

    if (!email || !password) {
      setError("Please fill in both fields.");
      return;
    }

    setLoading(true);
    try {
      const signInResult = await signIn({ username: email, password });

      const step = signInResult.nextStep?.signInStep;

      if (signInResult.isSignedIn) {
        const session = await fetchAuthSession();
        const token = session.tokens?.accessToken?.toString();

        if (token) {
          localStorage.setItem("accessToken", token);
        }
        navigate("/dashboard");
        return;
      }

      if (step === "CONFIRM_SIGN_UP") {
        // User must confirm first
        try {
          await resendSignUpCode({ username: email });
          setStage("confirm");
          setInfoMessage(
            "Your account isn’t verified yet. We’ve resent a verification code to your email."
          );
        } catch (resendErr: any) {
          console.error("Resend error:", resendErr);
          setError(
            "Failed to resend verification code. Please try again later."
          );
        }
        return;
      }

      if (step === "RESET_PASSWORD") {
        setError("You need to reset your password before logging in.");
        return;
      }

      // Default fallback
      setError("Unexpected login step: " + step);
    } catch (err: any) {
      console.error("❌ Login error (caught):", err);
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // --- CONFIRM HANDLER ---
  const handleConfirm = async () => {
    setError("");
    setInfoMessage("");
    if (!confirmationCode) {
      setError("Please enter your confirmation code.");
      return;
    }

    setLoading(true);
    try {
      await confirmSignUp({ username: email, confirmationCode });
      setInfoMessage("Email confirmed!");
      const { isSignedIn } = await signIn({ username: email, password });

      if (isSignedIn) {
        const session = await fetchAuthSession();
        const token = session.tokens?.accessToken?.toString();

        if (token) {
          localStorage.setItem("accessToken", token);
        }
      }

      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid or expired confirmation code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container
      maxWidth="xs"
      sx={{
        mt: 10,
        p: 4,
        boxShadow: 3,
        borderRadius: 3,
        textAlign: "center",
      }}
    >
      <Typography variant="h5" fontWeight="bold" mb={2}>
        {stage === "login" ? "Sign In" : "Confirm Your Email"}
      </Typography>

      {stage === "login" ? (
        <>
          <TextField
            label="Email"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <Alert severity="error">{error}</Alert>}
          {infoMessage && <Alert severity="info">{infoMessage}</Alert>}

          <Button
            fullWidth
            variant="contained"
            sx={{ mt: 3 }}
            onClick={handleLogin}
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}
          </Button>

          <Box mt={2}>
            <Typography variant="body2">
              Don’t have an account?{" "}
              <Button
                onClick={() => navigate("/register")}
                size="small"
                sx={{ textTransform: "none" }}
              >
                Register
              </Button>
            </Typography>
          </Box>
        </>
      ) : (
        <>
          <Typography sx={{ mb: 2 }}>
            We’ve sent a 6-digit code to your email.
          </Typography>

          <TextField
            label="Confirmation Code"
            fullWidth
            margin="normal"
            value={confirmationCode}
            onChange={(e) => setConfirmationCode(e.target.value)}
          />

          {error && <Alert severity="error">{error}</Alert>}
          {infoMessage && <Alert severity="info">{infoMessage}</Alert>}

          <Button
            fullWidth
            variant="contained"
            sx={{ mt: 3 }}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? "Verifying..." : "Verify Email"}
          </Button>

          <Button
            fullWidth
            variant="text"
            sx={{ mt: 1 }}
            onClick={() => setStage("login")}
          >
            Back to Login
          </Button>
        </>
      )}
    </Container>
  );
};

export default LoginPage;
