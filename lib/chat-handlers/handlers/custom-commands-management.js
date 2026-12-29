const ChatMessageHandler = require("../chat-message-handler.js");

const {
    CUSTOM_COMMAND_SET_COMMAND,
    CUSTOM_COMMAND_DELETE_COMMAND,
} = require("../commands.js");

const customCommandsManagementHandlers = [
    async function handleCustomCommands(p) {
        const command = p.words[2];
        if (!command) return;

        const action = p.words.slice(0, 2).join(" ");
        const commands = p.botshu.modules.customCommands;
        let reply;
        try {
            if (action === CUSTOM_COMMAND_SET_COMMAND && p.words[3]) {
                const response = p.words.slice(3).join(" ");
                await commands.set(command, response);
                reply = `Created command "${command}" with response: ${response}`;
            } else if (action === CUSTOM_COMMAND_DELETE_COMMAND) {
                await commands.delete(command);
                reply = `Deleted command "${command}"`;
            } else {
                return;
            }
        } catch (error) {
            console.error("Could not save custom commands:", error.code || error.name);
            reply = `Could not save changes to command "${command}".`;
        }
        try {
            await p.client.say(p.channel, reply);
        } catch (error) {
            console.error("Could not send command confirmation:", error.code || error.name);
        }
    },
];

/**
 * Custom commands management.
 */
module.exports = class CustomCommandsManagementHandler extends ChatMessageHandler {
    constructor() {
        super(customCommandsManagementHandlers);
    }
};
