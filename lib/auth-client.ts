"use client";
import { createAuthClient } from "better-auth/react";
// Same-origin URLs keep authentication cookies on the current deployment only.
export const authClient = createAuthClient();
