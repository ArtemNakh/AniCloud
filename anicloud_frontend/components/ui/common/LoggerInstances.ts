import { appLogger } from "./Logger";

export const authLogger = appLogger.child("auth");
export const registerLogger = authLogger.child("register");
export const loginLogger = authLogger.child("login");
