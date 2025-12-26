import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the database functions
vi.mock("./db", () => ({
  createPoliceReportRequest: vi.fn().mockResolvedValue(undefined),
  getRequestByNumber: vi.fn().mockImplementation((requestNumber: string) => {
    if (requestNumber === "PRR-12345678-TEST") {
      return Promise.resolve({
        id: 1,
        requestNumber: "PRR-12345678-TEST",
        fullName: "John Doe",
        dateOfBirth: "1990-01-15",
        email: "john.doe@example.com",
        phone: "(555) 123-4567",
        streetAddress: "123 Main St",
        city: "Springfield",
        state: "IL",
        zipCode: "62701",
        relationship: "involved_party",
        relationshipOther: null,
        reportNumber: "2024-001234",
        incidentDate: "2024-12-01",
        incidentStreet: "456 Oak Ave",
        incidentCity: "Springfield",
        incidentState: "IL",
        incidentZip: "62701",
        caseType: "traffic",
        caseDescription: "Traffic accident",
        deliveryMethod: "email",
        expedited: false,
        numberOfCopies: 1,
        status: "pending",
        statusNotes: null,
        estimatedReadyDate: "2024-12-08",
        assignedStaffId: null,
        createdAt: new Date("2024-12-01T10:00:00Z"),
        updatedAt: new Date("2024-12-01T10:00:00Z"),
      });
    }
    return Promise.resolve(null);
  }),
  getRequestById: vi.fn().mockImplementation((id: number) => {
    if (id === 1) {
      return Promise.resolve({
        id: 1,
        requestNumber: "PRR-12345678-TEST",
        fullName: "John Doe",
        dateOfBirth: "1990-01-15",
        email: "john.doe@example.com",
        phone: "(555) 123-4567",
        streetAddress: "123 Main St",
        city: "Springfield",
        state: "IL",
        zipCode: "62701",
        relationship: "involved_party",
        relationshipOther: null,
        reportNumber: "2024-001234",
        incidentDate: "2024-12-01",
        incidentStreet: "456 Oak Ave",
        incidentCity: "Springfield",
        incidentState: "IL",
        incidentZip: "62701",
        caseType: "traffic",
        caseDescription: "Traffic accident",
        deliveryMethod: "email",
        expedited: false,
        numberOfCopies: 1,
        status: "pending",
        statusNotes: null,
        estimatedReadyDate: "2024-12-08",
        assignedStaffId: null,
        createdAt: new Date("2024-12-01T10:00:00Z"),
        updatedAt: new Date("2024-12-01T10:00:00Z"),
      });
    }
    return Promise.resolve(null);
  }),
  getAllRequests: vi.fn().mockResolvedValue({
    requests: [
      {
        id: 1,
        requestNumber: "PRR-12345678-TEST",
        fullName: "John Doe",
        email: "john.doe@example.com",
        caseType: "traffic",
        incidentDate: "2024-12-01",
        status: "pending",
        createdAt: new Date("2024-12-01T10:00:00Z"),
      },
    ],
    total: 1,
  }),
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
  getAllStaff: vi.fn().mockResolvedValue([]),
}));

// Mock the notification function
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createPublicContext(): TrpcContext {
  return {
    user: null,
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
    id: 1,
    openId: "staff-user",
    email: "staff@police.gov",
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

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "admin-user",
    email: "admin@police.gov",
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

describe("Public Request Procedures", () => {
  describe("requests.submit", () => {
    it("should submit a new police report request successfully", async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.requests.submit({
        requesterInfo: {
          fullName: "Jane Smith",
          dateOfBirth: "1985-05-20",
          email: "jane.smith@example.com",
          phone: "(555) 987-6543",
          streetAddress: "789 Elm St",
          city: "Chicago",
          state: "IL",
          zipCode: "60601",
          relationship: "victim",
          relationshipOther: "",
        },
        incidentDetails: {
          reportNumber: "",
          incidentDate: "2024-12-10",
          incidentStreet: "100 State St",
          incidentCity: "Chicago",
          incidentState: "IL",
          incidentZip: "60601",
          caseType: "theft",
          caseDescription: "Vehicle break-in",
        },
        deliveryOptions: {
          deliveryMethod: "email",
          expedited: false,
          numberOfCopies: 1,
        },
      });

      expect(result.success).toBe(true);
      expect(result.requestNumber).toMatch(/^PRR-\d{8}-[A-Z0-9]{4}$/);
      expect(result.email).toBe("jane.smith@example.com");
    });

    it("should submit a request with video evidence", async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.requests.submit({
        requesterInfo: {
          fullName: "Bob Johnson",
          dateOfBirth: "1978-03-10",
          email: "bob@example.com",
          phone: "(555) 111-2222",
          streetAddress: "456 Pine St",
          city: "Denver",
          state: "CO",
          zipCode: "80202",
          relationship: "involved_party",
          relationshipOther: "",
        },
        incidentDetails: {
          reportNumber: "2024-555555",
          incidentDate: "2024-12-05",
          incidentStreet: "Highway 70",
          incidentCity: "Denver",
          incidentState: "CO",
          incidentZip: "80202",
          caseType: "traffic",
          caseDescription: "Multi-vehicle accident",
        },
        deliveryOptions: {
          deliveryMethod: "pickup",
          expedited: true,
          numberOfCopies: 2,
        },
        videoRequests: [
          {
            videoType: "dashcam",
            videoTypeOther: "",
            videoDescription: "Footage of accident from patrol car",
            videoDateStart: "2024-12-05",
            videoDateEnd: "2024-12-05",
            videoTimeStart: "14:00",
            videoTimeEnd: "14:30",
            vehicleNumber: "Unit 42",
            officerName: "Officer Smith",
            officerBadgeNumber: "1234",
          },
        ],
      });

      expect(result.success).toBe(true);
      expect(result.requestNumber).toBeDefined();
    });
  });

  describe("requests.lookupStatus", () => {
    it("should return request details for valid request number", async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.requests.lookupStatus({
        requestNumber: "PRR-12345678-TEST",
      });

      expect(result.requestNumber).toBe("PRR-12345678-TEST");
      expect(result.status).toBe("pending");
      expect(result.fullName).toBe("John Doe");
      expect(result.email).toBe("john.doe@example.com");
    });

    it("should throw error for invalid request number", async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.requests.lookupStatus({
          requestNumber: "INVALID-NUMBER",
        })
      ).rejects.toThrow("No request found with that number");
    });
  });
});

describe("Staff Dashboard Procedures", () => {
  describe("staff.getStats", () => {
    it("should return statistics for staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.staff.getStats();

      expect(result.pending).toBe(5);
      expect(result.processing).toBe(3);
      expect(result.ready).toBe(2);
      expect(result.completed).toBe(10);
      expect(result.denied).toBe(1);
      expect(result.total).toBe(21);
    });

    it("should return statistics for admin users", async () => {
      const ctx = createAdminContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.staff.getStats();

      expect(result.total).toBe(21);
    });

    it("should deny access to regular users", async () => {
      const ctx = createRegularUserContext();
      const caller = appRouter.createCaller(ctx);

      await expect(caller.staff.getStats()).rejects.toThrow("Staff access required");
    });

    it("should deny access to unauthenticated users", async () => {
      const ctx = createPublicContext();
      const caller = appRouter.createCaller(ctx);

      await expect(caller.staff.getStats()).rejects.toThrow();
    });
  });

  describe("staff.getAllRequests", () => {
    it("should return all requests for staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.staff.getAllRequests({
        limit: 20,
        offset: 0,
      });

      expect(result.requests).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.requests[0].requestNumber).toBe("PRR-12345678-TEST");
    });

    it("should deny access to regular users", async () => {
      const ctx = createRegularUserContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.staff.getAllRequests({ limit: 20, offset: 0 })
      ).rejects.toThrow("Staff access required");
    });
  });

  describe("staff.getRequestDetails", () => {
    it("should return request details for staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.staff.getRequestDetails({ id: 1 });

      expect(result.id).toBe(1);
      expect(result.requestNumber).toBe("PRR-12345678-TEST");
      expect(result.fullName).toBe("John Doe");
    });

    it("should throw error for non-existent request", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.staff.getRequestDetails({ id: 999 })
      ).rejects.toThrow("Request not found");
    });
  });

  describe("staff.updateStatus", () => {
    it("should update request status for staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.staff.updateStatus({
        id: 1,
        status: "processing",
        statusNotes: "Report located, preparing copy",
      });

      expect(result.success).toBe(true);
    });

    it("should deny access to regular users", async () => {
      const ctx = createRegularUserContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.staff.updateStatus({
          id: 1,
          status: "processing",
        })
      ).rejects.toThrow("Staff access required");
    });
  });

  describe("staff.addNote", () => {
    it("should add a note to a request for staff users", async () => {
      const ctx = createStaffContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.staff.addNote({
        requestId: 1,
        note: "Called requester to verify information",
        isInternal: true,
      });

      expect(result.success).toBe(true);
    });
  });
});
