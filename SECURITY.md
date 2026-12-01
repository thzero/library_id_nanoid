# Security policy

## Supported versions

| Version | Supported |
|---|---|
| 0.19.x | Yes |
| Older | No |

Only the latest minor release receives security fixes. Upgrade before reporting.

## Reporting a vulnerability

Do not open a public issue for a security problem.

Report it privately through [GitHub security advisories](https://github.com/thzero/library_id_nanoid/security/advisories/new). Include:

- the version of `@thzero/library_id_nanoid` affected
- a description of the problem and its impact
- steps or code to reproduce it

You should get an acknowledgment within 7 days. Once a fix is released the advisory is published with credit to the reporter, unless you ask otherwise.

## Deployment notes

- Ids come from nanoid, which uses a cryptographically secure random source. The defaults (21 characters, 16 for short ids, 64 character alphabet) are safe to use as hard to guess identifiers.
- `setAlphabet` and `init` throw unless the alphabet has 16 to 256 characters with none repeated, and `setLengthLong` / `setLengthShort` throw unless the length is an integer of at least 8. These are floors, not recommendations. Check [nanoid's collision calculator](https://zelark.github.io/nano-id-cc) before going below the defaults.
- `translateToShortId` and `translateToId` return their input unchanged. They do not validate anything, so check ids that come from a request before using them.
