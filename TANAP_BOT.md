# TanaP BOT
Visible unofficial OPBRBase fan assistant. It does not claim to be Tana P or Bandai Namco. It cannot read private mail and has no admin membership. The account uses regular Firebase Email/Password authentication and existing profile, chat and friend permissions. Only the scheduled worker posts as the bot. The browser never receives credentials.

## Operator setup
1. Use a dedicated account and a unique randomly generated password, unrelated to any owner's personal account. On a trusted machine set environment variables `OPBR_BOT_EMAIL` and `OPBR_BOT_PASSWORD` privately. Set `OPBR_BOT_TOKEN_FILE` to a new private file outside the repository; do not echo the token, password or file contents. Run `node tools/tanap-bot.mjs --enroll` for a new dedicated account or `--seed` when the account already exists. This creates an officially labeled player card and no chat posts. If a previous enrollment created the Auth account, use `--seed` on rerun.
2. Put the generated refresh token in the repository Actions secret `OPBR_BOT_REFRESH_TOKEN`, then remove the temporary file and clear the sensitive environment variables. Never give the account a site owner role.
3. GitHub Actions uses standard hosted Linux runners and repository read permission. The scheduler checks about every 20 minutes, but start time can be delayed. A manual run uses the default branch and the same config. Disable the workflow or remove the secret to stop it. Revoking the Firebase account's refresh tokens is the incident response if the token is exposed.
4. Optional no-write production check: `node tools/tanap-bot.mjs --verify` with private `OPBR_BOT_REFRESH_TOKEN` or `OPBR_BOT_TOKEN_FILE`.

## Behavior
- Replies to recent chat messages that explicitly mention `@TanaP`, `@TanaP BOT`, `@Танапи`, or that reply to the bot. Reads at most 30 community messages per tick, no personal chats or mail. At most one public post per tick. Curated tips appear at most once per Europe/Kyiv date (11:00–21:59) and only when no question was answered that tick.
- Answers are matched against the shipped glossary, character catalogue and curated site instructions. Unknown queries get a direct clarification request; no invented release dates or external AI service.
- Applies to genuine pending incoming friend requests (up to 12 per tick) using the dedicated account as recipient. Firebase rules continue to enforce block lists and participants.
- Deterministic create-only Firestore document IDs prevent duplicate tips and replies even across separate runs; chat's existing cooldown still applies.

## Instant replies
Ten reviewed glossary/help questions get an immediate, Firestore-verified answer. Any signed-in visitor can ask them naturally, and the answer and the user message are saved in one atomic transaction. The Rules reserve the reply-only document ID prefix, require a new authentic source message, and validate exact fixed answer text, bot identity and ownership in the same transaction. A rejected instant attempt falls back to saving only the original message. Other supported questions still go to the scheduled worker.
