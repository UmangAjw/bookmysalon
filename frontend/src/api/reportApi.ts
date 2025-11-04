import axiosInstance from "./axiosInstance";

export async function generateReport(salonId: string, reportDate: string) {
  try {
    const response = await axiosInstance.post(`/api/report/${salonId}`, null, {
      params: { reportDate },
    });
    return response.data;
  } catch (error: any) {
    console.error("Error generating report:", error);
    throw new Error(
      error.response?.data?.message || "Failed to generate report"
    );
  }
}

export async function fetchReports(salonId: string) {
  try {
    const response = await axiosInstance.get(`/api/report/${salonId}`);
    return response.data.reports || [];
  } catch (error: any) {
    console.error("Error fetching reports:", error);
    throw new Error(error.response?.data?.message || "Failed to fetch reports");
  }
}
