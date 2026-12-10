import { QueryClient } from "@tanstack/react-query";

// TanStack Query ki settings (poore app ke liye ek jagah).
//   staleTime: 30 sec tak data "taaza" (screen badalne par dobara request nahi)
//   retry:     network/server (5xx) galti par 1 baar; 4xx (galat request, anumati nahi) par nahi
export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) => count < 1 && (!error?.status || error.status >= 500),
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });
