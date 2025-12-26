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
