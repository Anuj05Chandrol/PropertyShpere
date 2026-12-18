import { HttpError } from "./errors.ts";
import type { Actor } from "./auth.ts";
export const propertyRoles = ["owner", "broker", "facility", "admin"];
export function allow(user: Actor, roles: string[]) {
  if (!roles.includes(user.role))
    throw new HttpError(403, "This action is unavailable for your role");
}
export function propertyScope(alias: string) {
  return `($2='admin' OR ($2='owner' AND EXISTS(SELECT FROM property_ownership o WHERE o.property_id=${alias} AND o.user_id=$1)) OR ($2 IN ('broker','facility') AND EXISTS(SELECT FROM property_assignments a WHERE a.property_id=${alias} AND a.user_id=$1)))`;
}
export function residentScope(
  property: string,
  resident: string,
  staff = ["owner", "broker"],
) {
  return `(${resident}=$1 OR ($2 IN ('admin',${staff.map((role) => "'" + role + "'").join(",")}) AND ${propertyScope(property)}))`;
}
export function found<T>(value: T | undefined): T {
  if (value === undefined) throw new HttpError(404, "Resource unavailable");
  return value;
}
