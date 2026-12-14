# Security Specification: Nagpur Acres Firestore Rules

## 1. Data Invariants
1. **User Profiles (`/users/{userId}`)**:
   - Only authenticated users with verified emails can create/read/update their own profile (`request.auth.uid == userId`).
   - Standard users cannot promote themselves to `admin` or change their `role` field.
   - PII (email, phone) is protected: non-owners and unauthenticated users cannot read user profiles.
   - The bootstrapped administrator (`shreyashivpeth@gmail.com` with `email_verified == true`) has administrative read access for user support.

2. **User Favorites (`/users/{userId}/favorites/{propertyId}`)**:
   - Only the parent user (`request.auth.uid == userId`) can view, add, or remove items from their favorites subcollection.
   - Unauthenticated or foreign users cannot inspect other clients' shortlisted properties.

3. **Visit Bookings (`/bookVisits/{visitId}`)**:
   - Clients must be signed in with email verification to create site visit bookings.
   - `incoming().userId` must strictly match `request.auth.uid` to prevent identity spoofing.
   - Users can only query (`list`) or fetch (`get`) bookings where `resource.data.userId == request.auth.uid`, or if the requester is the authorized administrator.
   - Users can update notes or cancel their own booking before completion.
   - Status transitions to `confirmed` or `completed` are reserved for administrators (`isAdmin()`).

4. **Public Submitted Properties (`/submittedProperties/{propertyId}`)**:
   - Contains **ZERO PII** (strict allowlist rejects any `ownerName`, `ownerMobile`, `phone`, or `email` fields).
   - Public visitors can `get` or bounded-`list` (`limit <= 100`) ONLY records where `published == true`.
   - Unpublished records (`published == false`) are strictly hidden from public reads/queries and accessible only to `isAdmin()`.
   - Property submitters can create a new listing with `published == true`, `status == 'Available'`, valid dynamic unit (`Acres` for `agricultural` or `Sq. Ft.` for `residential`), positive finite price/area, and bounded image/string sizes.
   - Updates (editing, unpublishing/republishing, changing status) and deletions are strictly restricted to `isAdmin()`.

5. **Submitted Property Images (`/submittedProperties/{propertyId}/images/{imageId}`)**:
   - Master Gate enforces parent `/submittedProperties/{propertyId}` exists.
   - Public visitors can read/list up to 10 images ONLY when the parent listing has `published == true` (or `isAdmin()`).
   - Only valid image documents (`imageData <= 450KB`, MIME in `jpeg`/`png`/`webp`, index `0..7`) can be created; updates and deletions require `isAdmin()`.

6. **Private Owner Contact Details (`/submittedPropertyOwners/{propertyId}`)**:
   - **Strict PII Isolation**: `allow get`, `allow list`, `allow update`, and `allow delete` are strictly restricted to `isAdmin()` (`shreyashivpeth@gmail.com` with `email_verified == true`).
   - Public users and standard signed-in users can NEVER read, query, modify, or delete owner names or mobile numbers.
   - Submission creation requires valid fields, exact `id == propertyId`, and valid `whatsappStatus`.

7. **Connection Health Check (`/test/{docId}`)**:
   - Read-only probe for client online/offline verification. Writes are blocked.

---

## 2. The "Dirty Dozen" Threat Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Read on Private Owner Contact Details**:
   `GET /submittedPropertyOwners/prop_123` without auth token -> PERMISSION_DENIED.
2. **Non-Admin Signed-In User Listing Owner Mobile Numbers**:
   `LIST /submittedPropertyOwners` as `user@gmail.com` -> PERMISSION_DENIED.
3. **Spoofed Admin Email without Email Verification**:
   `GET /submittedPropertyOwners/prop_123` with `email: "shreyashivpeth@gmail.com"` and `email_verified: false` -> PERMISSION_DENIED.
4. **Public User Reading Unpublished Property**:
   `GET /submittedProperties/prop_hidden` where `published == false` without admin token -> PERMISSION_DENIED.
5. **Unbounded Public List Query on Submitted Properties**:
   `LIST /submittedProperties` without `limit <= 100` and `where("published", "==", true)` -> PERMISSION_DENIED.
6. **PII Injection into Public Property Document**:
   `POST /submittedProperties/prop_evil` with extra field `{"ownerMobile": "9876543210"}` -> PERMISSION_DENIED.
7. **Public User Attempting to Unpublish or Tamper with Listing**:
   `PATCH /submittedProperties/prop_123` with `{"published": false}` without `isAdmin()` -> PERMISSION_DENIED.
8. **Orphan Image Subcollection Creation Without Parent Listing**:
   `POST /submittedProperties/nonexistent_prop/images/0` -> PERMISSION_DENIED.
9. **Malicious Giant Payload (Denial of Wallet)**:
   `POST /submittedProperties/prop_123` with 2MB `description` or `thumbnailData` -> PERMISSION_DENIED.
10. **Privilege Escalation on User Profile Create**:
    `POST /users/user_attacker` with payload `{"role": "admin"}` -> PERMISSION_DENIED.
11. **Identity Spoofing on Visit Booking**:
    `POST /bookVisits/visit_999` with `userId: "victim_uid"` while signed in as `"attacker_uid"` -> PERMISSION_DENIED.
12. **Writing to Unmapped Arbitrary Collection**:
    `POST /secret_internal_logs/log1` -> PERMISSION_DENIED by global default-deny rule.
