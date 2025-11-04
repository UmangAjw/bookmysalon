import React, { useState } from "react";
import {
  Container,
  Typography,
  TextField,
  Button,
  RadioGroup,
  FormControlLabel,
  Radio,
  Box,
  Alert,
  Paper,
} from "@mui/material";
import {
  signIn,
  signUp,
  confirmSignUp,
  fetchAuthSession,
} from "aws-amplify/auth";
import { useNavigate } from "react-router-dom";
import { useAuthRedirect } from "../hooks/useAuthRedirect";

const RegisterPage: React.FC = () => {
  useAuthRedirect();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    cell: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "user", // 'admin' or 'user'
  });

  const [confirmationCode, setConfirmationCode] = useState("");
  const [stage, setStage] = useState<"register" | "confirm">("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleRegister = async () => {
    setError("");

    // --- Validation ---
    if (!form.name.trim()) {
      setError("Full name is required");
      return;
    }

    if (!form.cell.trim()) {
      setError("Mobile number is required");
      return;
    }

    // Validate format: + followed by 11–15 digits
    if (!/^\+\d{11,15}$/.test(form.cell)) {
      setError("Mobile number must be in format +14165551234");
      return;
    }

    if (!form.email.trim()) {
      setError("Email is required");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await signUp({
        username: form.email,
        password: form.password,
        options: {
          userAttributes: {
            name: form.name,
            email: form.email,
            "custom:cell": form.cell,
            "custom:role": form.role,
          },
        },
      });
      setStage("confirm");
    } catch (err: any) {
      console.error("Sign-up error:", err);
      setError(err.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setError("");
    setLoading(true);
    try {
      await confirmSignUp({
        username: form.email,
        confirmationCode,
      });
      setSuccess(true);

      const { isSignedIn } = await signIn({
        username: form.email,
        password: form.password,
      });

      if (isSignedIn) {
        const session = await fetchAuthSession();
        const token = session.tokens?.accessToken?.toString();

        if (token) {
          localStorage.setItem("accessToken", token);
        }
      }
      navigate("/onboarding");
    } catch (err: any) {
      console.error("Confirm error:", err);
      setError(err.message || "Invalid or expired code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container
      maxWidth="sm"
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
      }}
    >
      <Paper
        elevation={4}
        sx={{
          p: 4,
          borderRadius: 3,
          width: "100%",
          maxWidth: 420,
          textAlign: "center",
        }}
      >
        <Typography variant="h5" fontWeight="bold" gutterBottom>
          {stage === "register" ? "Create an Account" : "Confirm Your Email"}
        </Typography>

        {stage === "register" ? (
          <>
            <TextField
              label="Full Name *"
              fullWidth
              margin="normal"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />

            <TextField
              label="Mobile Number *"
              fullWidth
              margin="normal"
              value={form.cell}
              onChange={(e) => setForm({ ...form, cell: e.target.value })}
              type="tel"
              inputProps={{ maxLength: 16 }}
              // helperText="Format: +14165551234"
              placeholder="+14165551234"
            />

            <TextField
              label="Email *"
              type="email"
              fullWidth
              margin="normal"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />

            <TextField
              label="Password *"
              type="password"
              fullWidth
              margin="normal"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            <TextField
              label="Confirm Password *"
              type="password"
              fullWidth
              margin="normal"
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
            />

            <Box mt={2}>
              <Typography variant="subtitle2" gutterBottom>
                Register as:
              </Typography>
              <RadioGroup
                row
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                sx={{ justifyContent: "center" }}
              >
                <FormControlLabel
                  value="admin"
                  control={<Radio />}
                  label="Admin"
                />
                {/* <FormControlLabel
                  value="user"
                  control={<Radio />}
                  label="User"
                /> */}
              </RadioGroup>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}

            <Button
              variant="contained"
              fullWidth
              sx={{ mt: 3 }}
              onClick={handleRegister}
              disabled={loading}
            >
              {loading ? "Creating..." : "Register"}
            </Button>

            <Typography variant="body2" sx={{ mt: 2 }}>
              Already have an account?{" "}
              <Button
                onClick={() => navigate("/login")}
                size="small"
                sx={{ textTransform: "none" }}
              >
                Login
              </Button>
            </Typography>
          </>
        ) : (
          <>
            <Typography sx={{ mb: 2 }}>
              We’ve sent a 6-digit verification code to your email.
            </Typography>

            <TextField
              label="Confirmation Code"
              fullWidth
              margin="normal"
              value={confirmationCode}
              onChange={(e) => setConfirmationCode(e.target.value)}
            />

            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success" sx={{ mt: 2 }}>
                ✅ Account confirmed! Redirecting...
              </Alert>
            )}

            <Button
              variant="contained"
              fullWidth
              sx={{ mt: 3 }}
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify Email"}
            </Button>
          </>
        )}
      </Paper>
    </Container>
  );
};

export default RegisterPage;
