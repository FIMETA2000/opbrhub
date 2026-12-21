# Counter in «На сайте»

The production UI displays only the `site_owner_metrics/registered` Firestore aggregate. Only the verified website owner can read it; no browser can write it. The number is a snapshot, with a localised refresh time, not live presence or the public directory size.

The trusted operator runner `snapshot-with-firebase-cli.cjs --count-only|--publish` uses the already authorised Firebase CLI on the release PC and requires `OPBR_FIREBASE_CLI_LIB` to point to that installation's `lib` directory. No new credentials are provisioned. The existing operator needs Firebase Auth account-list permission and, for publish mode, Firestore admin access to write one aggregate. Do not run with tracing, expose any auth token, or write identity responses to disk. This is not a browser script.

Only Auth UID and sign-in provider IDs are requested, using the Firebase partial-response mask. Guest identities with no real provider and the two runtime accounts (the token writer and TanaP) are excluded. If an unexpected field or provider appears, the runner leaves the previous snapshot intact. Update the exclusions before creating new Firebase Auth service accounts. If the PC is unavailable at a scheduled refresh, keep the last successful timestamp; do not display zero or silently age the timestamp.

See [Google's masked list endpoint](https://docs.cloud.google.com/identity-platform/docs/reference/rest/v1/projects.accounts/batchGet).
