# BotShu

Chat bot for Mushu. Automated `!eng` command. If a chat message is not in English it reminds the user to follow the chat rules. After 3 strikes the user is timed out.

## Commands

| Command                    | Description                             |
| -------------------------- | --------------------------------------- |
| `!botshu enable`           | Enable the bot.                         |
| `!botshu disable`          | Disable the bot.                        |
| `!botshu status`           | Prints bot status and version           |
| `!botshu reset all`        | Reset strikes for all users.            |
| `!botshu reset {username}` | Reset strikes for the given user.       |
| `!botshu count {username}` | See the number of strikes of the user.  |
| `!botshu setmessage {msg}` | Customize the offline message.          |
| `!botshu setcommand {name} {response}` | Create or replace a custom command. |
| `!botshu deletecommand {name}` | Delete a custom command. |

For example, `!botshu setcommand !hello Hello everyone!` makes the bot reply
to `!hello`. Custom commands are shared across the bot's channels and saved in
`commands.<TWITCH_USER_ID_MUSHU>.json` in the existing Azure Blob container.
The first edit creates the blob. Disabling the bot keeps the saved commands.

## Credits

Red dragon favicon <a href="https://www.flaticon.com/free-icons/chinese-new-year">created by khulqi Rosyid via Flaticon</a>
