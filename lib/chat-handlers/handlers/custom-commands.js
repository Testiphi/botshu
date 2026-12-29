const ChatMessageHandler = require("../chat-message-handler.js");

// Cooldown time in seconds for some commands.
const CUSTOM_COMMANDS_SLEEP_TIME = 1;

var customCommandsSleeping = false;

const customCommandsHandlers = [
    function handleCustomCommand(p) {
        const msg = p.botshu.modules.customCommands.get(p.words[0]);
        if (msg !== undefined && !customCommandsSleeping) {
            p.client.say(p.channel, msg);
            customCommandsSleeping = true;
            setTimeout(
                () => (customCommandsSleeping = false),
                CUSTOM_COMMANDS_SLEEP_TIME * 1000
            );
        }
    },
];

/**
 * Custom commands handler
 */
module.exports = class CustomCommandsHandler extends ChatMessageHandler {
    constructor() {
        super(customCommandsHandlers);
    }
};
