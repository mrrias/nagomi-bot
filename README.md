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
- Sends conversation transcripts to a configured support channel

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

## Commands

| Command | Description |
| --- | --- |
| `/vent` | Start an anonymous support conversation |
| `/report` | Report your active support conversation |
| `/options action:request_close` | Ask staff to close your active conversation |
| `/options action:report` | Report an active conversation as staff |
| `/options action:close` | Close a conversation assigned to you |

## Support and documentation

- [Documentation](https://mrrias.github.io/nagomi-tos-privacy/)
- [Terms of Service](https://mrrias.github.io/nagomi-tos-privacy/terms.html)
- [Privacy Policy](https://mrrias.github.io/nagomi-tos-privacy/privacy.html)

![Nagomi Bot demo](assets/demo.gif)