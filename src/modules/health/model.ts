export type HealthStatusResponse = {
  status: "connected" | "error";
  dbType: string;
  currentTime?: string;
  message?: string;
};
