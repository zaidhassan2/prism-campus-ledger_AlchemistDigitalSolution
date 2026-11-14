import { delay } from "@/shared/api/mock-db";
import type { User } from "@/shared/lib/types";

export const authApi = { currentUser: () => delay<User>({ name: "Sana Mirza", role: "Accounts Officer" }, 100) };
