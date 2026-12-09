import { api } from "@/lib/apiClient";

// Module ki saari API calls iski services/ folder mein
export const getHealth = () => api.get("/health");
