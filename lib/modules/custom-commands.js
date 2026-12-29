// Custom commands are shared across the bot's channels, as before.
module.exports = class CustomCommands {
    #commands;
    #pending = Promise.resolve();

    constructor(storage, userId) {
        this.storage = storage;
        this.blobName = `commands.${userId}.json`;
    }

    async initialize() {
        let entries = [];
        try {
            entries = await this.storage.readJsonFromBlobStorage(this.blobName);
        } catch (error) {
            // Only a missing blob means there are no saved commands yet.
            if (error.code !== "BlobNotFound") throw error;
        }

        const isCommand = entry =>
            Array.isArray(entry) &&
            entry.length === 2 &&
            entry.every(value => typeof value === "string");
        if (!Array.isArray(entries) || !entries.every(isCommand)) {
            throw new Error("Invalid custom commands data");
        }
        this.#commands = new Map(entries);
    }

    get(command) {
        return this.#commands?.get(command);
    }

    set(command, response) {
        return this.#update(commands => commands.set(command, response));
    }

    delete(command) {
        return this.#update(commands => commands.delete(command));
    }

    #update(edit) {
        // Chat callbacks can overlap. Base each edit on the last successful save.
        const save = this.#pending.then(async () => {
            if (!this.#commands) throw new Error("Custom commands not loaded");
            const next = new Map(this.#commands);
            edit(next);
            await this.storage.storeJsonToBlobStorage([...next], this.blobName);
            this.#commands = next;
        });
        // Report errors to the caller without blocking subsequent edits.
        this.#pending = save.catch(() => {});
        return save;
    }
};
