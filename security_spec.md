# Kedai Cwiyo Firestore Security Specification

## 1. Data Invariants
- Public visitors can only read (`get`/`list`) documents where `active == true` in `/products`, `/vouchers`, and `/flash_sales`.
- Only verified admins (`isOwnerAdmin()` with verified email `lalagamaa77@gmail.com` or an authorized UID present in `/admins/{uid}`) may create, update, delete, or read inactive documents.
- Every write must pass strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly` on update), type checks, size caps, and regex ID validation.
- `ownerId` must equal `request.auth.uid` on creation and remain immutable on update.
- `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
- Self-escalation to `/admins/{uid}` is strictly denied; only the verified owner email (`lalagamaa77@gmail.com`) can manage `/admins`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated write to `/products/netflix` -> DENIED.
2. Authenticated non-admin write to `/products/netflix` -> DENIED.
3. Unverified email claiming `lalagamaa77@gmail.com` (`email_verified: false`) writing `/products/netflix` -> DENIED.
4. Non-admin reading inactive product (`active: false`) -> DENIED.
5. Non-admin attempting self-insert into `/admins/{ownUid}` -> DENIED.
6. Admin injecting ghost field `{ isHack: true }` into `/products/netflix` -> DENIED (`hasOnly`).
7. Admin spoofing `ownerId` to another UID on create -> DENIED.
8. Admin modifying immutable `createdAt` or `ownerId` on update -> DENIED.
9. Admin sending forged client `updatedAt` timestamp != `request.time` -> DENIED.
10. Admin submitting invalid document ID (`netflix/../../x` or >128 chars) -> DENIED (`isValidId`).
11. Admin submitting `variants` array > 25 items or empty name -> DENIED.
12. Admin submitting negative `salePriceK` or invalid `category` enum -> DENIED.
