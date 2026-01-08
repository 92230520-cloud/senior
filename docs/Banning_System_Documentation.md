# User Banning System Documentation

## Overview
This document details the implementation of the User Banning System. The feature allows administrators to ban users from the system, preventing them from logging in.

## Technical Implementation

### Database Changes
**New Collection: `bannedusers`**
- Created a new Mongoose model `BannedUser` in `back/models/BannedUser.js`.
- **Fields:**
  - `userId`: Reference to the `Users` collection (ObjectId).
  - `email`: String (for distinct queries).
  - `bannedAt`: Date of the ban.

### Backend Updates (`back/routes/auth.js`)
1.  **Ban Endpoint (`POST /admin/users/:id/ban`)**:
    - Restricted to Admins only (`verifyAdmin` middleware).
    - Checks if the user exists.
    - Checks if the user is already banned.
    - Adds an entry to `BannedUser` collection.
2.  **Unban Endpoint (`POST /admin/users/:id/unban`)**:
    - Restricted to Admins only.
    - Checks if the user is currently banned.
    - Removes the entry from `BannedUser` collection, restoring access.
3.  **Login Logic Update (`POST /login`)**:
    - Added a check after verifying user credentials.
    - Queries `BannedUser` collection for the user's email.
    - If found, returns a `403 Forbidden` status with the message: "Access denied. You have been banned from the system."

### Frontend Updates
1.  **Admin Panel (`AdminUsers.js`)**:
    - Added a "Ban" button (Red Ban Icon) for active users.
    - Added an "Unban" button (Green Check Icon) for already banned users.
    - Implemented `handleBan` and `handleUnban` functions.
    - Added confirmation dialogs for both actions.
    - Displays success/error toast notifications.
2.  **Login System (`SessionProvider.js`)**:
    - Improved error handling in the `login` function.
    - Now correctly parses and displays specific error messages from the backend (e.g., "Access denied...").

## APIs
- **POST** `/api/user/admin/users/:id/ban`
    - **Headers**: `auth-token` (Admin Token)
    - **Response**: `{ message: "User has been banned successfully" }`
- **POST** `/api/user/admin/users/:id/unban`
    - **Headers**: `auth-token` (Admin Token)
    - **Response**: `{ message: "User has been unbanned successfully" }`

## Usage
### Banning a User
1.  Log in as an Administrator.
2.  Navigate to the "Manage Users" page.
3.  Click the Red Ban icon next to a user.
4.  Confirm the action.
5.  The user is banned and cannot log in.

### Unbanning a User
1.  Navigate to the "Manage Users" page.
2.  Locate the banned user (identified by the Green Unban icon).
3.  Click the Green Check icon.
4.  Confirm the action.
5.  The user is unbanned and can log in again.
