# Safe Track Travels — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Country & Catalog Isolation**: Every document in `/candidates/{candidateId}` has a valid `country` (`QA`, `SA`, `KW`, or `JO`), uppercase `code` (`^[A-Z0-9_\-]+$`), valid integer `age` (18–65), bounded arrays (`languages <= 8`, `skills <= 10`, `skillsAr <= 10`), and boolean `published`.
2. **Public Reads Limited to Published CVs**: Unauthenticated visitors and non-admin signed-in users can only `get` or `list` `/candidates` documents where `resource.data.published == true`. Draft/unpublished candidates are visible only to verified admins.
3. **PII Isolation on Inquiries**: `/inquiries/{inquiryId}` holds phone numbers, names, and household notes. It MUST NEVER be publicly readable or readable by ordinary signed-in users. Only verified admins may `get`, `list`, `update`, or `delete` inquiries.
4. **Strict Initial Inquiry State**: Public `create` on `/inquiries/{inquiryId}` must set `status == 'new'`, cannot include `adminNote`, and must use server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
5. **No Self-Assigned Admin Privileges**: `/admins/{uid}` can only be written by an existing verified admin (or bootstrapped admin `monoar884884@gmail.com` with `email_verified == true`). Non-admins cannot spoof admin email with `email_verified == false`.
6. **Immutable Temporal & Core Inquiry Fields**: `createdAt` is immutable on update across all collections. On `/inquiries` updates, admins may only modify `status`, `adminNote`, and `updatedAt`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field on Candidate Create**: Admin creates `/candidates/qa-999` with extra field `isSuperFeatured: true` -> rejected by `hasOnly(...)`.
2. **Non-Admin Candidate Create**: Random authenticated user creates `/candidates/qa-998` -> rejected by `isAdmin()`.
3. **Unauthenticated Inquiry List (PII Scrape)**: Anonymous visitor runs `list` on `/inquiries` -> rejected by `isAdmin()`.
4. **Non-Admin Authenticated Inquiry Get (PII Leak)**: Verified non-admin user reads `/inquiries/inq-1` -> rejected by `isAdmin()`.
5. **Email Spoofing Attack**: User with `token.email == 'monoar884884@gmail.com'` and `token.email_verified == false` attempts to list `/inquiries` -> rejected by `request.auth.token.email_verified == true`.
6. **Inquiry Status Tampering on Create**: Public submits `/inquiries/inq-2` with `status: 'closed'` -> rejected by `data.status == 'new'`.
7. **Inquiry AdminNote Injection on Create**: Public submits `/inquiries/inq-3` with `adminNote: 'fake'` -> rejected by `hasOnly(...)`.
8. **Fake Client Timestamp on Create**: Public submits `/inquiries/inq-4` with `createdAt: "2020-01-01T00:00:00Z"` -> rejected by `createdAt == request.time`.
9. **Resource Poisoning / Oversized ID**: Attacker creates `/inquiries/<150-char-id>` -> rejected by `isValidId(inquiryId)`.
10. **Value Poisoning on Candidate Update**: Admin updates `/candidates/qa-101` setting `age: 12` or `name: <200 chars>` -> rejected by `isValidCandidate(incoming())`.
11. **Unbounded Array Attack**: Admin sets `skills` to 15 elements on `/candidates/qa-101` -> rejected by `data.skills.size() <= 10`.
12. **Self-Privilege Escalation**: Non-admin user writes `/admins/{theirUid}` with `{ active: true }` -> rejected by `isAdmin()`.
