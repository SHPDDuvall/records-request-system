import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the database functions
vi.mock("./db", () => ({
  createPoliceReportRequest: vi.fn().mockResolvedValue(undefined),
  getRequestByNumber: vi.fn().mockResolvedValue(null),
  getRequestById: vi.fn().mockResolvedValue(null),
  getAllRequests: vi.fn().mockResolvedValue({ requests: [], total: 0 }),
  updateRequestStatus: vi.fn().mockResolvedValue(undefined),
  assignStaffToRequest: vi.fn().mockResolvedValue(undefined),
  getRequestStats: vi.fn().mockResolvedValue({
    pending: 5,
    processing: 3,
    ready: 2,
    completed: 10,
    denied: 1,
    total: 21,
  }),
  createVideoRequest: vi.fn().mockResolvedValue(undefined),
  getVideoRequestsByRequestId: vi.fn().mockResolvedValue([]),
  updateVideoRequestStatus: vi.fn().mockResolvedValue(undefined),
  createRequestNote: vi.fn().mockResolvedValue(undefined),
  getNotesByRequestId: vi.fn().mockResolvedValue([]),
  createFileAttachment: vi.fn().mockResolvedValue(undefined),
  getAttachmentsByRequestId: vi.fn().mockResolvedValue([]),
  deleteFileAttachment: vi.fn().mockResolvedValue(undefined),
  getAllStaff: vi.fn().mockResolvedValue([
    { id: 1, name: "Admin User", email: "admin@shakeronline.com", role: "admin" },
    { id: 2, name: "Staff Member", email: "staff@shakeronline.com", role: "staff" },
  ]),
  getRequestsWithAssignments: vi.fn().mockResolvedValue({
    requests: [
      {
        id: 1,
        requestNumber: "PRR-12345678-TEST",
        fullName: "John Doe",
        email: "john@example.com",
        caseType: "traffic",
        incidentDate: "2024-12-01",
        status: "pending",
        assignedStaffId: 2,
        createdAt: new Date("2024-12-01T10:00:00Z"),
        assignedStaffName: "Staff Member",
        assignedStaffEmail: "staff@shakeronline.com",
      },
    ],
    total: 1,
  }),
  getStaffAssignmentSummary: vi.fn().mockResolvedValue([
    {
      staffId: 1,
      staffName: "Admin User",
      staffEmail: "admin@shakeronline.com",
      totalAssigned: 5,
      pendingCount: 2,
      processingCount: 3,
    },
    {
      staffId: 2,
      staffName: "Staff Member",
      staffEmail: "staff@shakeronline.com",
      totalAssigned: 8,
      pendingCount: 3,
      processingCount: 5,
    },
  ]),
}));

// Mock the notification function
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@shakeronline.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createStaffContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "staff-user",
    email: "staff@shakeronline.com",
    name: "Staff Member",
    loginMethod: "manus",
    role: "staff",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

function createRegularUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 3,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("Admin Procedures", () => {
  describe("admin.getStaffAssignments", () => {
    it("should return staff assignment summary for admin users", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.admin.getStaffAssignments();

      expect(result).toHaveLength(2);
      expect(result[0].staffName).toBe("Admin User");
      expect(result[0].totalAssigned).toBe(5);
      expect(result[1].staffName).toBe("Staff Member");
      expect(result[1].totalAssigned).toBe(8);
    });

    it("should deny access to staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      await expect(caller.admin.getStaffAssignments()).rejects.toThrow("Admin access required");
    });

    it("should deny access to regular users", async () => {
      const ctx = createRegularUserContext();
      const caller = appRouter.createCaller(ctx);

      await expect(caller.admin.getStaffAssignments()).rejects.toThrow("Admin access required");
    });
  });

  describe("admin.getRequestsWithAssignments", () => {
    it("should return requests with assignment info for admin users", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.admin.getRequestsWithAssignments({
        limit: 50,
        offset: 0,
      });

      expect(result.requests).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.requests[0].assignedStaffName).toBe("Staff Member");
    });

    it("should deny access to staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.admin.getRequestsWithAssignments({ limit: 50, offset: 0 })
      ).rejects.toThrow("Admin access required");
    });
  });

  describe("admin.assignStaffToRequest", () => {
    it("should assign staff to request for admin users", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.admin.assignStaffToRequest({
        requestId: 1,
        staffId: 2,
      });

      expect(result.success).toBe(true);
    });

    it("should unassign staff from request when staffId is null", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.admin.assignStaffToRequest({
        requestId: 1,
        staffId: null,
      });

      expect(result.success).toBe(true);
    });

    it("should deny access to staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.admin.assignStaffToRequest({ requestId: 1, staffId: 2 })
      ).rejects.toThrow("Admin access required");
    });

    it("should deny access to regular users", async () => {
      const ctx = createRegularUserContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.admin.assignStaffToRequest({ requestId: 1, staffId: 2 })
      ).rejects.toThrow("Admin access required");
    });
  });
});

describe("Role-Based Access Control", () => {
  it("should allow admin to access staff procedures", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    // Admin should be able to access staff procedures
    const stats = await caller.staff.getStats();
    expect(stats.total).toBe(21);
  });

  it("should allow staff to access staff procedures", async () => {
    const ctx = createStaffContext();
    const caller = appRouter.createCaller(ctx);

    // Staff should be able to access staff procedures
    const stats = await caller.staff.getStats();
    expect(stats.total).toBe(21);
  });

  it("should deny regular users from staff procedures", async () => {
    const ctx = createRegularUserContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.staff.getStats()).rejects.toThrow("Staff access required");
  });

  it("should deny staff from admin procedures", async () => {
    const ctx = createStaffContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.admin.getStaffAssignments()).rejects.toThrow("Admin access required");
  });
});
