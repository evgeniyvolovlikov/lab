# Personal blog and classifications

Blog is a personal knowledge base. It is intentionally independent from the algorithm catalog.

- A material has one material type, one or more categories, and zero or more tags.
- Types, categories and tags are independent user-managed lists. Existing built-in types are initial
  records, not an exhaustive enumeration.
- Types and categories use stable IDs. Tags retain the existing string-based material contract;
  their registry uses stable IDs and renames propagate atomically to every material. Tag titles are
  case-insensitively unique.
- The existing `categoryId` / `category` contract represents the primary category. Optional
  `categoryIds` / `categories` extend it with additional categories. Existing payloads and snapshots
  remain readable.
- The filter endpoint adds `types` and `tagDefinitions`; its existing `categories` and `tags` fields
  remain.
- The list and detail include `typeTitle` for custom or renamed types, plus all linked categories.
- Old snapshots migrate on read; on the next successful mutation the expanded snapshot is persisted.
  Deleting the last material does not remove its classifications.
- Rename updates related material metadata, including archived materials. Deletion of a referenced
  classification returns 409. No cascade deletion of materials.
- New classification names are trimmed and checked for duplicates; limits are 80 characters for
  categories/types and 40 for tags. Tags may not contain commas in the registry.
- The composition screen can create and select classifications without navigating away. Existing
  text-entry tags are registered on successful material save.
- Mock data is local to the browser/origin and runs only in the mock/test configuration, not
  production. Do not treat IndexedDB as a permanent backup.

## HTTP contract

Existing material endpoints are unchanged. The additional classification endpoints are:

| Method | Path                                   | Purpose                               |
| ------ | -------------------------------------- | ------------------------------------- |
| POST   | /api/posts/{types,categories,tags}     | Create classification, body `{title}` |
| PATCH  | /api/posts/{types,categories,tags}/:id | Rename classification, body `{title}` |
| DELETE | /api/posts/{types,categories,tags}/:id | Delete an unused classification       |

Creation returns 201, rename 200, deletion 204. Invalid names return 422, duplicate names or in-use
deletions 409, unknown IDs 404.

## Pinned materials

List and detail responses include optional `pinnedAt` (UTC timestamp or null). Old snapshots without
this field are treated as unpinned without changing the IndexedDB schema or clearing any stored
records. `PATCH /api/posts/:id/pin` accepts `{ "pinned": true }` or `{ "pinned": false }` and
returns the material (200), 404 for an unknown ID or 422 for a non-boolean value. Pinning is
idempotent and does not change `updatedAt`. Editing or archiving a material retains its pin. Filters
are applied before pin priority, then the requested sort is applied within each group before
pagination. Archived pins are only visible in the archive.
