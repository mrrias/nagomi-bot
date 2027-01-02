# Nagomi Bot

Nagomi is a Discord bot for anonymous, staff-assisted support conversations.

Members can start a support conversation with `/vent`. Nagomi sends the request
to a dedicated support queue, where staff can claim it and continue the
conversation through direct messages with the bot.

## What Nagomi does

- Provides an anonymous `/vent` support request
- Routes support requests to a dedicated staff queue
- Lets support staff claim conversations
- Relays messages between members and assigned staff through DMs
- Supports reporting and close requests
- Sends readable closure summaries and full transcripts to a configured support channel
- Welcomes newly added servers with a brief `/vent` introduction

## How it works

1. A member runs `/vent` and completes a short support intake.
2. Nagomi posts the anonymous request to the support queue.
3. A support staff member claims the request.
4. The member and staff exchange messages through their DMs with the bot.
5. Staff can close the conversation, which creates a transcript for the support
   team.

Nagomi keeps one active conversation per member and one active claim per staff
member. A member can start `/vent` from a guild or from a DM, but support requests
are handled by the configured support server.

## Data storage

Active support conversations are stored in SQLite at `data/nagomi.sqlite`.
Docker Compose keeps this directory in the `nagomi-data` named volume. The
database is created automatically on startup. Keep the volume when updating or
recreating the container; deleting it permanently deletes active conversation
data.

The database is intended for one bot instance on one host. Back up the database
with SQLite's online backup API rather than copying the database file while the
bot is running.

For deployment, keep the same Compose project name and named volume used by
the current bot, then run `docker compose up -d --build`. Check startup with
`docker compose logs -f discord-bot`. Do not use `docker compose down -v` when
updating; `-v` deletes the database volume.

## Commands

| Command | Description |
| --- | --- |
| `/apply` | Open the staff application and support-server links |
| `/vent` | Start an anonymous support conversation |
| `/report` | Report your active support conversation |
| `/options action:request_close` | Ask staff to close your active conversation |
| `/options action:report` | Report an active conversation as staff |
| `/options action:close` | Close a conversation assigned to you |

![Nagomi Bot demo](assets/demo.gif)

## Terms & Privacy

- [Terms of Service](https://mrrias.github.io/nagomi-tos-privacy/terms.html)
- [Privacy Policy](https://mrrias.github.io/nagomi-tos-privacy/privacy.html)