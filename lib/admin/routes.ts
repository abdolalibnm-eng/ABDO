/**
 * The owner panel lives at a hidden, unlinked route. It is guarded twice on the
 * server (middleware.ts and app/zaza-control/layout.tsx): anyone who is not the
 * admin gets the regular 404 page. The real protection is Row Level Security.
 */
export const ADMIN_BASE = "/zaza-control";

export const adminPath = (path = "") => `${ADMIN_BASE}${path}`;
