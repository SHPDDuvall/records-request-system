import { eq, desc, and, or, like, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  policeReportRequests, InsertPoliceReportRequest, PoliceReportRequest,
  videoRequests, InsertVideoRequest, VideoRequest,
  requestNotes, InsertRequestNote, RequestNote,
  fileAttachments, InsertFileAttachment, FileAttachment
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER OPERATIONS ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllStaff() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select()
    .from(users)
    .where(or(eq(users.role, 'admin'), eq(users.role, 'staff')));
  return result;
}

// ============ POLICE REPORT REQUEST OPERATIONS ============

export async function createPoliceReportRequest(data: InsertPoliceReportRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(policeReportRequests).values(data);
  return data.requestNumber;
}

export async function getRequestByNumber(requestNumber: string) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select()
    .from(policeReportRequests)
    .where(eq(policeReportRequests.requestNumber, requestNumber))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function getRequestById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select()
    .from(policeReportRequests)
    .where(eq(policeReportRequests.id, id))
    .limit(1);
  
  return result.length > 0 ? result[0] : null;
}

export async function getAllRequests(filters?: {
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return { requests: [], total: 0 };
  
  const conditions = [];
  
  if (filters?.status && filters.status !== 'all') {
    conditions.push(eq(policeReportRequests.status, filters.status as any));
  }
  
  if (filters?.search) {
    const searchTerm = `%${filters.search}%`;
    conditions.push(
      or(
        like(policeReportRequests.requestNumber, searchTerm),
        like(policeReportRequests.fullName, searchTerm),
        like(policeReportRequests.email, searchTerm),
        like(policeReportRequests.reportNumber, searchTerm)
      )
    );
  }
  
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  
  // Get total count
  const countResult = await db.select({ count: sql<number>`count(*)` })
    .from(policeReportRequests)
    .where(whereClause);
  const total = countResult[0]?.count ?? 0;
  
  // Get paginated results
  let query = db.select()
    .from(policeReportRequests)
    .where(whereClause)
    .orderBy(desc(policeReportRequests.createdAt));
  
  if (filters?.limit) {
    query = query.limit(filters.limit) as any;
  }
  if (filters?.offset) {
    query = query.offset(filters.offset) as any;
  }
  
  const requests = await query;
  
  return { requests, total };
}

export async function updateRequestStatus(
  id: number, 
  status: string, 
  statusNotes?: string,
  estimatedReadyDate?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: Partial<PoliceReportRequest> = { 
    status: status as any 
  };
  
  if (statusNotes !== undefined) {
    updateData.statusNotes = statusNotes;
  }
  if (estimatedReadyDate !== undefined) {
    updateData.estimatedReadyDate = estimatedReadyDate;
  }
  
  await db.update(policeReportRequests)
    .set(updateData)
    .where(eq(policeReportRequests.id, id));
}

export async function assignStaffToRequest(requestId: number, staffId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(policeReportRequests)
    .set({ assignedStaffId: staffId })
    .where(eq(policeReportRequests.id, requestId));
}

export async function getRequestsWithAssignments(filters?: {
  staffId?: number;
  status?: string;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return { requests: [], total: 0 };
  
  const conditions = [];
  
  if (filters?.staffId) {
    conditions.push(eq(policeReportRequests.assignedStaffId, filters.staffId));
  }
  
  if (filters?.status && filters.status !== 'all') {
    conditions.push(eq(policeReportRequests.status, filters.status as any));
  }
  
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  
  // Get total count
  const countResult = await db.select({ count: sql<number>`count(*)` })
    .from(policeReportRequests)
    .where(whereClause);
  const total = countResult[0]?.count ?? 0;
  
  // Get paginated results with staff info
  const requests = await db.select({
    id: policeReportRequests.id,
    requestNumber: policeReportRequests.requestNumber,
    fullName: policeReportRequests.fullName,
    email: policeReportRequests.email,
    caseType: policeReportRequests.caseType,
    incidentDate: policeReportRequests.incidentDate,
    status: policeReportRequests.status,
    assignedStaffId: policeReportRequests.assignedStaffId,
    createdAt: policeReportRequests.createdAt,
    assignedStaffName: users.name,
    assignedStaffEmail: users.email,
  })
    .from(policeReportRequests)
    .leftJoin(users, eq(policeReportRequests.assignedStaffId, users.id))
    .where(whereClause)
    .orderBy(desc(policeReportRequests.createdAt))
    .limit(filters?.limit || 50)
    .offset(filters?.offset || 0);
  
  return { requests, total };
}

export async function getStaffAssignmentSummary() {
  const db = await getDb();
  if (!db) return [];
  
  // Get count of requests per staff member
  const result = await db.select({
    staffId: users.id,
    staffName: users.name,
    staffEmail: users.email,
    totalAssigned: sql<number>`count(${policeReportRequests.id})`,
    pendingCount: sql<number>`sum(case when ${policeReportRequests.status} = 'pending' then 1 else 0 end)`,
    processingCount: sql<number>`sum(case when ${policeReportRequests.status} = 'processing' then 1 else 0 end)`,
  })
    .from(users)
    .leftJoin(policeReportRequests, eq(users.id, policeReportRequests.assignedStaffId))
    .where(or(eq(users.role, 'admin'), eq(users.role, 'staff')))
    .groupBy(users.id, users.name, users.email);
  
  return result;
}

export async function getRequestStats() {
  const db = await getDb();
  if (!db) return { pending: 0, processing: 0, ready: 0, completed: 0, denied: 0, total: 0 };
  
  const result = await db.select({
    status: policeReportRequests.status,
    count: sql<number>`count(*)`
  })
    .from(policeReportRequests)
    .groupBy(policeReportRequests.status);
  
  const stats = { pending: 0, processing: 0, ready: 0, completed: 0, denied: 0, total: 0 };
  
  for (const row of result) {
    if (row.status in stats) {
      (stats as any)[row.status] = Number(row.count);
    }
    stats.total += Number(row.count);
  }
  
  return stats;
}

// ============ VIDEO REQUEST OPERATIONS ============

export async function createVideoRequest(data: InsertVideoRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(videoRequests).values(data);
  return result;
}

export async function getVideoRequestsByRequestId(requestId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(videoRequests)
    .where(eq(videoRequests.requestId, requestId))
    .orderBy(desc(videoRequests.createdAt));
}

export async function updateVideoRequestStatus(
  id: number, 
  status: string, 
  statusNotes?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updateData: Partial<VideoRequest> = { status: status as any };
  if (statusNotes !== undefined) {
    updateData.statusNotes = statusNotes;
  }
  
  await db.update(videoRequests)
    .set(updateData)
    .where(eq(videoRequests.id, id));
}

// ============ REQUEST NOTES OPERATIONS ============

export async function createRequestNote(data: InsertRequestNote) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(requestNotes).values(data);
}

export async function getNotesByRequestId(requestId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(requestNotes)
    .where(eq(requestNotes.requestId, requestId))
    .orderBy(desc(requestNotes.createdAt));
}

// ============ FILE ATTACHMENT OPERATIONS ============

export async function createFileAttachment(data: InsertFileAttachment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(fileAttachments).values(data);
}

export async function getAttachmentsByRequestId(requestId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(fileAttachments)
    .where(eq(fileAttachments.requestId, requestId))
    .orderBy(desc(fileAttachments.createdAt));
}

export async function deleteFileAttachment(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(fileAttachments).where(eq(fileAttachments.id, id));
}
