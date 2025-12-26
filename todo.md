# Police Records Request System - TODO

## Public Features
- [x] Multi-step request form (Requester Info, Incident Details, Delivery Options, Video Request, Review)
- [x] Request status lookup by request number
- [x] Responsive design with government/municipal blue styling
- [x] Print confirmation capability

## Staff Features
- [x] Staff authentication with role-based access (admin/staff)
- [x] Dashboard with statistics (pending, processing, ready, completed counts)
- [x] Request management interface with filtering and search
- [x] Update request status functionality
- [x] Add internal notes to requests
- [x] Update estimated ready dates

## Video Request Feature
- [x] Video request option for dashcam footage
- [x] Video request option for other video evidence types
- [ ] File upload capability for supporting documents

## Backend Features
- [x] Database schema for requests, video requests, and notes
- [x] tRPC procedures for public request submission
- [x] tRPC procedures for status lookup
- [x] tRPC procedures for staff request management
- [x] Email notification for request confirmation (via owner notification)
- [x] Email notification for status updates (via owner notification)

## Testing
- [x] Vitest tests for request submission
- [x] Vitest tests for status lookup
- [x] Vitest tests for staff operations


## Bug Fixes
- [x] Fix tab styling to only show bottom border when active (not sides or top)

## New Features
- [x] Admin can view/manage staff assignments for requests
- [x] Staff assignment list showing who is assigned to what request
- [x] Ensure dashboard is properly secured (role-based access)
- [x] Brand for Shaker Heights Police Department with logo patch

## Print & Export Features
- [x] Print functionality for public status lookup page
- [x] PDF export for staff reports with filtering options (CSV export)
- [x] Printable request detail view for staff

## Staff Login & Deployment
- [x] Create dedicated staff login page with SHPD branding
- [x] Require authentication before accessing staff dashboard
- [x] Prepare for deployment to request.shakerpd.com

## Email Notifications
- [x] Set up SMTP email service with DreamHost
- [x] Send confirmation email when request is submitted
- [x] Send status update notifications when request status changes
- [x] Create professional email templates with SHPD branding

## File Upload Capability
- [x] Allow requesters to upload supporting documents (ID, authorization letters)
- [x] Allow staff to upload completed reports for download
- [x] Store files in S3 with metadata in database
- [x] Display uploaded files in request detail view

## Bulk Status Updates
- [x] Add checkbox selection to requests list
- [x] Implement bulk status update action
- [x] Update multiple requests simultaneously

## Reporting & Analytics
- [x] Create reports page with request volume trends
- [x] Show average processing times
- [x] Display staff workload metrics
- [x] Add charts and visualizations
