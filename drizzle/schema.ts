import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "staff"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Police report requests table
 */
export const policeReportRequests = mysqlTable("police_report_requests", {
  id: int("id").autoincrement().primaryKey(),
  requestNumber: varchar("requestNumber", { length: 32 }).notNull().unique(),
  
  // Requester Information
  fullName: varchar("fullName", { length: 255 }).notNull(),
  dateOfBirth: varchar("dateOfBirth", { length: 10 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  streetAddress: varchar("streetAddress", { length: 255 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 2 }).notNull(),
  zipCode: varchar("zipCode", { length: 10 }).notNull(),
  relationship: varchar("relationship", { length: 50 }).notNull(),
  relationshipOther: varchar("relationshipOther", { length: 255 }),
  
  // Incident Details
  reportNumber: varchar("reportNumber", { length: 50 }),
  incidentDate: varchar("incidentDate", { length: 10 }).notNull(),
  incidentStreet: varchar("incidentStreet", { length: 255 }),
  incidentCity: varchar("incidentCity", { length: 100 }).notNull(),
  incidentState: varchar("incidentState", { length: 2 }).notNull(),
  incidentZip: varchar("incidentZip", { length: 10 }),
  caseType: varchar("caseType", { length: 50 }).notNull(),
  caseDescription: text("caseDescription"),
  
  // Delivery Options
  deliveryMethod: mysqlEnum("deliveryMethod", ["pickup", "mail", "email"]).notNull(),
  expedited: boolean("expedited").default(false).notNull(),
  numberOfCopies: int("numberOfCopies").default(1).notNull(),
  
  // Request Status
  status: mysqlEnum("status", ["pending", "processing", "ready", "completed", "denied"]).default("pending").notNull(),
  statusNotes: text("statusNotes"),
  estimatedReadyDate: varchar("estimatedReadyDate", { length: 10 }),
  
  // Assigned Staff
  assignedStaffId: int("assignedStaffId"),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PoliceReportRequest = typeof policeReportRequests.$inferSelect;
export type InsertPoliceReportRequest = typeof policeReportRequests.$inferInsert;

/**
 * Video requests table - for dashcam and other video evidence
 */
export const videoRequests = mysqlTable("video_requests", {
  id: int("id").autoincrement().primaryKey(),
  requestId: int("requestId").notNull(),
  
  // Video Type
  videoType: mysqlEnum("videoType", ["dashcam", "bodycam", "surveillance", "interview", "other"]).notNull(),
  videoTypeOther: varchar("videoTypeOther", { length: 255 }),
  
  // Video Details
  videoDescription: text("videoDescription"),
  videoDateStart: varchar("videoDateStart", { length: 10 }),
  videoDateEnd: varchar("videoDateEnd", { length: 10 }),
  videoTimeStart: varchar("videoTimeStart", { length: 8 }),
  videoTimeEnd: varchar("videoTimeEnd", { length: 8 }),
  
  // Vehicle/Officer Info (for dashcam/bodycam)
  vehicleNumber: varchar("vehicleNumber", { length: 50 }),
  officerName: varchar("officerName", { length: 255 }),
  officerBadgeNumber: varchar("officerBadgeNumber", { length: 50 }),
  
  // Status
  status: mysqlEnum("status", ["pending", "processing", "ready", "completed", "denied", "not_found"]).default("pending").notNull(),
  statusNotes: text("statusNotes"),
  
  // Timestamps
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VideoRequest = typeof videoRequests.$inferSelect;
export type InsertVideoRequest = typeof videoRequests.$inferInsert;

/**
 * Request notes table - internal staff notes
 */
export const requestNotes = mysqlTable("request_notes", {
  id: int("id").autoincrement().primaryKey(),
  requestId: int("requestId").notNull(),
  staffId: int("staffId").notNull(),
  staffName: varchar("staffName", { length: 255 }).notNull(),
  note: text("note").notNull(),
  isInternal: boolean("isInternal").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RequestNote = typeof requestNotes.$inferSelect;
export type InsertRequestNote = typeof requestNotes.$inferInsert;

/**
 * File attachments table - for supporting documents
 */
export const fileAttachments = mysqlTable("file_attachments", {
  id: int("id").autoincrement().primaryKey(),
  requestId: int("requestId").notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileKey: varchar("fileKey", { length: 512 }).notNull(),
  fileUrl: varchar("fileUrl", { length: 1024 }).notNull(),
  fileType: varchar("fileType", { length: 100 }).notNull(),
  fileSize: int("fileSize").notNull(),
  uploadedBy: varchar("uploadedBy", { length: 255 }),
  uploadType: mysqlEnum("uploadType", ["requester", "staff"]).default("requester").notNull(),
  description: varchar("description", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FileAttachment = typeof fileAttachments.$inferSelect;
export type InsertFileAttachment = typeof fileAttachments.$inferInsert;
