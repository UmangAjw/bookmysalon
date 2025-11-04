import React, { useState, useEffect, useCallback } from "react";
import {
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Skeleton,
  IconButton,
  Divider,
  Box,
  Alert,
  Snackbar,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import dayjs, { Dayjs } from "dayjs";

import { useSalon } from "../context/salonContext";

// Assuming your API functions are here
import { generateReport, fetchReports } from "../api/reportApi";

// --- Types ---
interface Report {
  name: string;
  generatedAt: string;
  s3Url: string;
  downloadUrl: string;
}

interface SnackbarState {
  open: boolean;
  message: string;
  severity: "success" | "error";
}

interface InsightsProps {
  salonId?: string;
}

// --- Component ---
const Insights: React.FC<InsightsProps> = () => {
  const { salonId } = useSalon();
  // --- State ---
  const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());
  const [openDialog, setOpenDialog] = useState(false);

  // State for generating a new report
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // State for fetching the list of reports
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // State for user feedback
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "success",
  });

  // --- Data Fetching ---
  const loadReports = useCallback(async () => {
    setIsLoadingReports(true);
    setFetchError(null); // Clear previous errors
    try {
      const data = await fetchReports(salonId!);
      if (data)
        setReports(
          data?.map((r: any) => ({
            name: r.fileName,
            generatedAt: r.generatedAt,
            s3Url: r.s3Url,
            downloadUrl: r.downloadUrl,
          }))
        );
    } catch (err) {
      console.error("Failed to load reports:", err);
      setFetchError("Failed to load existing reports. Please try again later.");
    } finally {
      setIsLoadingReports(false);
    }
  }, [salonId]); // Dependency on salonId

  useEffect(() => {
    loadReports();
  }, [loadReports]); // Run once on mount (and if loadReports changes)

  // --- Handlers ---
  const handleGenerateClick = () => setOpenDialog(true);
  const handleDialogClose = () => setOpenDialog(false);

  const handleConfirmGenerate = async () => {
    setOpenDialog(false);
    setIsGenerating(true);
    setGenerateError(null); // Clear previous errors

    try {
      await generateReport(salonId!, selectedDate.format("YYYY-MM-DD"));
      setSnackbar({
        open: true,
        message:
          "Report generation started. It will appear in the list shortly.",
        severity: "success",
      });
      // Refresh the list to show the new report (or its pending state)
      await loadReports();
    } catch (err) {
      console.error("Failed to generate report:", err);
      const errorMsg = "Failed to start report generation.";
      setGenerateError(errorMsg);
      setSnackbar({ open: true, message: errorMsg, severity: "error" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // --- Render Functions for List ---
  const renderReportList = () => {
    if (isLoadingReports) {
      return (
        <Stack spacing={1}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" height={60} />
          ))}
        </Stack>
      );
    }

    if (fetchError) {
      return <Alert severity="error">{fetchError}</Alert>;
    }

    if (reports.length === 0) {
      return (
        <Box textAlign="center" p={3}>
          <Typography variant="body1" color="text.secondary">
            No reports have been generated yet.
          </Typography>
        </Box>
      );
    }

    return (
      <Paper variant="outlined">
        <List disablePadding>
          {reports.map((r, idx) => (
            <ListItem
              key={idx}
              divider={idx < reports.length - 1}
              secondaryAction={
                <IconButton
                  edge="end"
                  component="a"
                  href={r.downloadUrl}
                  target="_blank"
                  download
                  aria-label={`Download report ${r.name}`}
                >
                  <DownloadIcon />
                </IconButton>
              }
            >
              <ListItemText
                primary={`${r.name}`} // Assuming it's always PDF
                secondary={`Generated: ${dayjs(r.generatedAt).format(
                  "YYYY-MM-DD HH:mm:ss"
                )}`}
              />
            </ListItem>
          ))}
        </List>
      </Paper>
    );
  };

  // --- Main Render ---
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 }, maxWidth: 800, margin: "auto" }}>
      <Stack spacing={4}>
        {/* --- Section: Generate Report --- */}
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={600}>
            Generate Salon Report
          </Typography>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems="flex-start" // Align items to the top
          >
            <TextField
              label="Report Date"
              type="date"
              size="small" // Changed from medium
              value={selectedDate.format("YYYY-MM-DD")}
              onChange={(e) => setSelectedDate(dayjs(e.target.value))}
              InputLabelProps={{ shrink: true }}
              sx={{ flex: 1, minWidth: 200 }}
            />
            <Button
              variant="contained"
              color="primary"
              onClick={handleGenerateClick}
              disabled={isGenerating}
              startIcon={isGenerating ? <CircularProgress size={20} /> : null}
              sx={{ minWidth: 150 }} // Removed fixed height
            >
              {isGenerating ? "Generating..." : "Generate"}
            </Button>
          </Stack>
          {generateError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {generateError}
            </Alert>
          )}
        </Stack>

        <Divider />

        {/* --- Section: Previous Reports --- */}
        <Stack spacing={2}>
          <Typography variant="h6" fontWeight={500}>
            Previously Generated Reports
          </Typography>
          {renderReportList()}
        </Stack>
      </Stack>

      {/* --- Confirmation Dialog --- */}
      <Dialog open={openDialog} onClose={handleDialogClose}>
        <DialogTitle>Confirm Report Generation</DialogTitle>
        <DialogContent>
          <Typography>
            Do you want to generate a report for{" "}
            <strong>{selectedDate.format("YYYY-MM-DD")}</strong>?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirmGenerate}>
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      {/* --- Feedback Snackbar --- */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default Insights;
