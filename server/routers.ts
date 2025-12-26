import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { 
  createPoliceReportRequest, 
  getRequestByNumber, 
  getRequestById,
  getAllRequests, 
  updateRequestStatus,
  assignStaffToRequest,
  getRequestStats,
  createVideoRequest,
  getVideoRequestsByRequestId,
  updateVideoRequestStatus,
  createRequestNote,
  getNotesByRequestId,
  createFileAttachment,
  getAttachmentsByRequestId,
  deleteFileAttachment,
  getAllStaff,
  getRequestsWithAssignments,
  getStaffAssignmentSummary
} from "./db";
import { notifyOwner } from "./_core/notification";
import { sendRequestConfirmation, sendStatusUpdate } from "./email";

// Helper to generate request number
function generateRequestNumber(): string {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PRR-${timestamp}-${random}`;
}

// Helper to calculate estimated ready date
function calculateEstimatedReadyDate(expedited: boolean): string {
  const days = expedited ? 3 : 7;
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

// Staff/Admin procedure middleware
const staffProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin' && ctx.user.role !== 'staff') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Staff access required' });
  }
  return next({ ctx });
});

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

// Input schemas
const requesterInfoSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number is required"),
  streetAddress: z.string().min(1, "Street address is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().length(2, "State is required"),
  zipCode: z.string().min(5, "ZIP code is required"),
  relationship: z.string().min(1, "Relationship is required"),
  relationshipOther: z.string().optional(),
});

const incidentDetailsSchema = z.object({
  reportNumber: z.string().optional(),
  incidentDate: z.string().min(1, "Incident date is required"),
  incidentStreet: z.string().optional(),
  incidentCity: z.string().min(1, "Incident city is required"),
  incidentState: z.string().length(2, "Incident state is required"),
  incidentZip: z.string().optional(),
  caseType: z.string().min(1, "Case type is required"),
  caseDescription: z.string().optional(),
});

const deliveryOptionsSchema = z.object({
  deliveryMethod: z.enum(["pickup", "mail", "email"]),
  expedited: z.boolean().default(false),
  numberOfCopies: z.number().min(1).max(10).default(1),
});

const videoRequestSchema = z.object({
  videoType: z.enum(["dashcam", "bodycam", "surveillance", "interview", "other"]),
  videoTypeOther: z.string().optional(),
  videoDescription: z.string().optional(),
  videoDateStart: z.string().optional(),
  videoDateEnd: z.string().optional(),
  videoTimeStart: z.string().optional(),
  videoTimeEnd: z.string().optional(),
  vehicleNumber: z.string().optional(),
  officerName: z.string().optional(),
  officerBadgeNumber: z.string().optional(),
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // Public request procedures
  requests: router({
    // Submit a new request
    submit: publicProcedure
      .input(z.object({
        requesterInfo: requesterInfoSchema,
        incidentDetails: incidentDetailsSchema,
        deliveryOptions: deliveryOptionsSchema,
        videoRequests: z.array(videoRequestSchema).optional(),
      }))
      .mutation(async ({ input }) => {
        const requestNumber = generateRequestNumber();
        const estimatedReadyDate = calculateEstimatedReadyDate(input.deliveryOptions.expedited);
        
        // Create the main request
        await createPoliceReportRequest({
          requestNumber,
          ...input.requesterInfo,
          ...input.incidentDetails,
          ...input.deliveryOptions,
          status: "pending",
          estimatedReadyDate,
        });
        
        // Get the created request to get its ID
        const request = await getRequestByNumber(requestNumber);
        
        // Create video requests if any
        if (request && input.videoRequests && input.videoRequests.length > 0) {
          for (const videoReq of input.videoRequests) {
            await createVideoRequest({
              requestId: request.id,
              ...videoReq,
              status: "pending",
            });
          }
        }
        
        // Send notification to owner about new request
        try {
          await notifyOwner({
            title: "New Police Report Request",
            content: `A new police report request (${requestNumber}) has been submitted by ${input.requesterInfo.fullName}. Case type: ${input.incidentDetails.caseType}. Please review in the staff dashboard.`
          });
        } catch (e) {
          console.error("Failed to send notification:", e);
        }
        
        // Send confirmation email
        try {
          await sendRequestConfirmation({
            to: input.requesterInfo.email,
            fullName: input.requesterInfo.fullName,
            requestNumber,
            caseType: input.incidentDetails.caseType,
            incidentDate: input.incidentDetails.incidentDate,
            deliveryMethod: input.deliveryOptions.deliveryMethod === 'pickup' ? 'In-Person Pickup' 
              : input.deliveryOptions.deliveryMethod === 'mail' ? 'Mail Delivery' 
              : 'Email Delivery',
          });
        } catch (e) {
          console.error("Failed to send confirmation email:", e);
        }
        
        return {
          success: true,
          requestNumber,
          estimatedReadyDate,
          email: input.requesterInfo.email,
        };
      }),

    // Look up request status (public)
    lookupStatus: publicProcedure
      .input(z.object({
        requestNumber: z.string().min(1, "Request number is required"),
      }))
      .query(async ({ input }) => {
        const request = await getRequestByNumber(input.requestNumber.toUpperCase());
        
        if (!request) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'No request found with that number',
          });
        }
        
        // Return only public-facing information
        return {
          requestNumber: request.requestNumber,
          status: request.status,
          fullName: request.fullName,
          email: request.email,
          caseType: request.caseType,
          incidentDate: request.incidentDate,
          deliveryMethod: request.deliveryMethod,
          estimatedReadyDate: request.estimatedReadyDate,
          statusNotes: request.statusNotes,
          createdAt: request.createdAt,
        };
      }),
  }),

  // Staff dashboard procedures
  staff: router({
    // Get dashboard statistics
    getStats: staffProcedure.query(async () => {
      return getRequestStats();
    }),

    // Get all requests with filtering
    getAllRequests: staffProcedure
      .input(z.object({
        status: z.string().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(100).default(20),
        offset: z.number().min(0).default(0),
      }).optional())
      .query(async ({ input }) => {
        return getAllRequests(input);
      }),

    // Get single request details
    getRequestDetails: staffProcedure
      .input(z.object({
        id: z.number(),
      }))
      .query(async ({ input }) => {
        const request = await getRequestById(input.id);
        if (!request) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Request not found',
          });
        }
        
        const videoReqs = await getVideoRequestsByRequestId(input.id);
        const notes = await getNotesByRequestId(input.id);
        const attachments = await getAttachmentsByRequestId(input.id);
        
        return {
          ...request,
          videoRequests: videoReqs,
          notes,
          attachments,
        };
      }),

    // Update request status
    updateStatus: staffProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "processing", "ready", "completed", "denied"]),
        statusNotes: z.string().optional(),
        estimatedReadyDate: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        // Get the request first to get old status and email
        const request = await getRequestById(input.id);
        if (!request) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Request not found' });
        }
        
        const oldStatus = request.status;
        
        await updateRequestStatus(
          input.id, 
          input.status, 
          input.statusNotes,
          input.estimatedReadyDate
        );
        
        // Add a note about the status change
        await createRequestNote({
          requestId: input.id,
          staffId: ctx.user.id,
          staffName: ctx.user.name || 'Staff',
          note: `Status updated to "${input.status}"${input.statusNotes ? `: ${input.statusNotes}` : ''}`,
          isInternal: true,
        });
        
        // Send status update email if status actually changed
        if (oldStatus !== input.status) {
          try {
            await sendStatusUpdate({
              to: request.email,
              fullName: request.fullName,
              requestNumber: request.requestNumber,
              oldStatus,
              newStatus: input.status,
              statusNotes: input.statusNotes,
              estimatedReadyDate: input.estimatedReadyDate || request.estimatedReadyDate || undefined,
            });
          } catch (e) {
            console.error("Failed to send status update email:", e);
          }
        }
        
        return { success: true };
      }),

    // Add note to request
    addNote: staffProcedure
      .input(z.object({
        requestId: z.number(),
        note: z.string().min(1, "Note is required"),
        isInternal: z.boolean().default(true),
      }))
      .mutation(async ({ input, ctx }) => {
        await createRequestNote({
          requestId: input.requestId,
          staffId: ctx.user.id,
          staffName: ctx.user.name || 'Staff',
          note: input.note,
          isInternal: input.isInternal,
        });
        
        return { success: true };
      }),

    // Update video request status
    updateVideoStatus: staffProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "processing", "ready", "completed", "denied", "not_found"]),
        statusNotes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await updateVideoRequestStatus(input.id, input.status, input.statusNotes);
        return { success: true };
      }),

    // Assign staff to request
    assignStaff: staffProcedure
      .input(z.object({
        requestId: z.number(),
        staffId: z.number(),
      }))
      .mutation(async ({ input }) => {
        await assignStaffToRequest(input.requestId, input.staffId);
        return { success: true };
      }),

    // Get all staff members
    getAllStaff: staffProcedure.query(async () => {
      return getAllStaff();
    }),
  }),

  // Admin-only procedures
  admin: router({
    // Get staff assignment summary
    getStaffAssignments: adminProcedure.query(async () => {
      return getStaffAssignmentSummary();
    }),

    // Get requests with assignment info (for admin view)
    getRequestsWithAssignments: adminProcedure
      .input(z.object({
        staffId: z.number().optional(),
        status: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      }).optional())
      .query(async ({ input }) => {
        return getRequestsWithAssignments(input);
      }),

    // Assign staff to request (admin only)
    assignStaffToRequest: adminProcedure
      .input(z.object({
        requestId: z.number(),
        staffId: z.number().nullable(),
      }))
      .mutation(async ({ input, ctx }) => {
        await assignStaffToRequest(input.requestId, input.staffId as any);
        
        // Add a note about the assignment
        const staffList = await getAllStaff();
        const assignedStaff = staffList.find(s => s.id === input.staffId);
        
        await createRequestNote({
          requestId: input.requestId,
          staffId: ctx.user.id,
          staffName: ctx.user.name || 'Admin',
          note: input.staffId 
            ? `Request assigned to ${assignedStaff?.name || 'staff member'}` 
            : 'Request unassigned',
          isInternal: true,
        });
        
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
