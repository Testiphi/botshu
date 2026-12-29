const { test } = require("node:test");
const assert = require("node:assert/strict");
const CustomCommands = require("../lib/modules/custom-commands.js");
const Management = require("../lib/chat-handlers/handlers/custom-commands-management.js");

function blobStorage() {
    const blobs = new Map();
    return {
        async readJsonFromBlobStorage(name) {
            if (!blobs.has(name)) {
                throw Object.assign(new Error(), { code: "BlobNotFound" });
            }
            return JSON.parse(blobs.get(name));
        },
        async storeJsonToBlobStorage(data, name) {
            blobs.set(name, JSON.stringify(data));
        },
    };
}

async function start(storage) {
    const commands = new CustomCommands(storage, "123");
    await commands.initialize();
    return commands;
}

function manage(commands, message) {
    const { promise, resolve } = Promise.withResolvers();
    new Management().handleMessage({
        message,
        words: message.split(" "),
        botshu: { modules: { customCommands: commands } },
        client: { say: (channel, reply) => resolve(reply) },
    });
    return promise;
}

test("custom commands survive restarts, including edits and deletions", async () => {
    const storage = blobStorage();
    const commands = await start(storage);
    await manage(commands, "!botshu setcommand !hi Hello");
    await manage(commands, "!botshu setcommand !bye Goodbye");
    const restored = await start(storage);
    assert.equal(restored.get("!hi"), "Hello");
    await manage(restored, "!botshu setcommand !hi 你好 👋");
    await manage(restored, "!botshu deletecommand !bye");
    const reloaded = await start(storage);
    assert.equal(reloaded.get("!hi"), "你好 👋");
    assert.equal(reloaded.get("!bye"), undefined);
    await reloaded.delete("!hi");
    assert.equal((await start(storage)).get("!hi"), undefined);
});

test("overlapping changes apply in order and only become visible after upload", async () => {
    const storage = blobStorage();
    const commands = await start(storage);
    const upload = storage.storeJsonToBlobStorage;
    const gate = Promise.withResolvers();
    let calls = 0;
    storage.storeJsonToBlobStorage = async (...args) => {
        if (++calls === 1) await gate.promise;
        await upload(...args);
    };
    const first = manage(commands, "!botshu setcommand !a one");
    const second = commands.set("!b", "two");
    await Promise.resolve();
    assert.equal(calls, 1);
    assert.equal(commands.get("!a"), undefined);
    gate.resolve();
    const [reply] = await Promise.all([first, second]);
    assert.match(reply, /Created command/);
    const restored = await start(storage);
    assert.equal(restored.get("!a"), "one");
    assert.equal(restored.get("!b"), "two");
});

test("blob storage preserves UTF-8 responses across chunk boundaries", async (t) => {
    const { Readable } = require("node:stream");
    const { BlobServiceClient } = require("@azure/storage-blob");
    const storage = require("../lib/storage.js");
    let bytes;
    const client = {
        getContainerClient: () => client,
        getBlockBlobClient: () => client,
        async upload(data, length) {
            bytes = Buffer.from(data);
            assert.equal(length, bytes.length);
        },
        async download() {
            const chunks = Array.from(bytes, byte => Buffer.from([byte]));
            return { readableStreamBody: Readable.from(chunks, { objectMode: false }) };
        },
    };
    t.mock.method(BlobServiceClient, "fromConnectionString", () => client);
    const entries = [["!hi", "你好 👋"]];
    await storage.storeJsonToBlobStorage(entries, "commands.123.json");
    assert.deepEqual(await storage.readJsonFromBlobStorage("commands.123.json"), entries);
});

test("failed edits are reported and do not leak into the next save", async (t) => {
    t.mock.method(console, "error", () => {});
    const storage = blobStorage();
    const commands = await start(storage);
    await commands.set("!hi", "old");
    const upload = storage.storeJsonToBlobStorage;
    storage.storeJsonToBlobStorage = async () => { throw new Error("offline"); };
    const reply = await manage(commands, "!botshu setcommand !hi new");
    assert.match(reply, /Could not save/);
    assert.equal(commands.get("!hi"), "old");
    storage.storeJsonToBlobStorage = upload;
    await commands.set("!bye", "bye");
    assert.equal((await start(storage)).get("!hi"), "old");
});

test("unreadable or malformed data cannot be overwritten with an empty list", async () => {
    for (const read of [
        async () => { throw new Error("unavailable"); },
        async () => [["!hi", null]],
    ]) {
        const storage = blobStorage();
        storage.readJsonFromBlobStorage = read;
        const commands = new CustomCommands(storage, "123");
        await assert.rejects(commands.initialize());
        await assert.rejects(commands.set("!hi", "new"), /not loaded/);
    }
});
