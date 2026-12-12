# Security Specification — Nagpur Acres Firestore Rules

## 1. Data Invariants
1. **Strict PII Isolation on `/postedProperties/{propertyId}`**: Posted properties are publicly readable on the website and MUST NEVER store seller contact numbers, phone numbers, emails, or any shadow fields. `hasOnly(...)` rejects any unknown or PII field.
2. **Image Payload Guard**: `imageData` must be a valid base64 `data:image/(jpeg|jpg|png|webp);base64,...` string between 22 and 450,000 bytes to prevent resource exhaustion and non-image script injection.
3. **Immutable Posted Listings for Visitors**: Public visitors can create new `/postedProperties/{propertyId}` documents matching the schema and read/list up to 100 documents, while only verified admins (`shreyashivpeth@gmail.com` with `email_verified == true`) can update or delete them.
4. **User & Booking Isolation**: `/users/{userId}` and `/bookVisits/{visitId}` remain strictly owner- or verified-admin-only.

## 2. Adversarial Threat Payloads (Must Return PERMISSION_DENIED)
1. **PII Leak Attempt**: Creating `/postedProperties/p1` with `contactNumber: "+91 9876543210"` -> blocked by `keys().hasOnly(...)`.
2. **Shadow Field Injection**: Creating `/postedProperties/p2` with `isVerified: true` -> blocked by `keys().hasOnly(...)`.
3. **Oversized Image DoS**: Creating `/postedProperties/p3` with `imageData` > 450,000 bytes -> blocked by `imageData.size() <= 450000`.
4. **XSS/SVG Injection**: Creating `/postedProperties/p4` with `imageData: "data:image/svg+xml;base64,..."` -> blocked by image MIME regex.
5. **Invalid Category**: Creating `/postedProperties/p5` with `category: "commercial"` -> blocked by enum check.
6. **ID Poisoning**: Creating `/postedProperties/bad$id` or mismatched `data.id != propertyId` -> blocked by `isValidId` + `data.id == propertyId`.
7. **Unauthorized Update**: Public visitor modifying an existing `/postedProperties/p1` -> blocked by `isAdmin()`.
8. **Unauthorized Delete**: Public visitor deleting `/postedProperties/p1` -> blocked by `isAdmin()`.
9. **Unbounded List Scrape**: Listing `/postedProperties` with `limit(500)` or no limit -> blocked by `request.query.limit <= 100`.
10. **Negative Price**: Creating `/postedProperties/p6` with `priceValue: -100` -> blocked by `priceValue >= 0`.
11. **Admin Email Spoof**: Unverified token (`email_verified: false`) with admin email attempting delete -> blocked by `email_verified == true`.
12. **Self-Admin Escalation**: Creating `/users/{uid}` with `role: "admin"` -> blocked by `incoming().role == 'user'`.
