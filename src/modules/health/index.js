// Module ka public "darwaza". Baaki app sirf yahan se import kare:
//   import { HealthStatus } from "@/modules/health";
// Module ke andar ki files ko seedha import mat karo.

export { default as HealthStatus } from "./components/HealthStatus";
export * from "./services/health.service";
