export interface HealthStatusResponse {
  status: "connected" | "error";
  dbType: string;
  currentTime?: string;
  message?: string;
}
