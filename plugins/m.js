
const config = require('../config');
const { cmd, commands } = require('../command');
const fs = require('fs');
const { runtime } = require('../lib/functions');
const axios = require('axios');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const ImageKit = require('imagekit');

// ==========================================
// SABQI-MD DARK RED MENU
// ==========================================

const BOT_IMAGE = "https://i.ibb.co/GfQmJmjb/5277d0994d2a.jpg";

// ==========================================
// CATEGORY FORMAT
// ==========================================

// Lambe message mein WhatsApp formatting chor deta hai,
// is liye command lines bilkul saadi hain aur menu hisson mein jata hai.
const MAX_CHARS = 3000;
const MAX_LINES = 60;

const categoryName = (raw) => {
    const name = String(raw || '')
        .replace(/[^a-z0-9 ]/gi, '')
        .trim()
        .toLowerCase();
    if (name === 'setting') return 'settings';
    return name || 'misc';
};

// { category => [unique commands] }
const getCategories = (list) => {
    const map = new Map();
    const seen = new Set();

    for (const c of list) {
        const pattern = typeof c.pattern === 'string' ? c.pattern.trim() : '';
        if (!pattern || seen.has(pattern)) continue;
        seen.add(pattern);

        const key = categoryName(c.category);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(pattern);
    }

    return map;
};

const categoryBlocks = (name, patterns, prefix) => {
    const blocks = [];

    for (let i = 0; i < patterns.length; i += MAX_LINES) {
        const lines = patterns
            .slice(i, i + MAX_LINES)
            .map(p => `┋ ${prefix}${p}`)
            .join('\n');
        const title = name.toUpperCase() + (i ? ' (aage)' : '');

        blocks.push(`*${title} COMMANDS*\n╭┉┉┉┉┉┉┉┉┉┉┉┉━⍟\n${lines}\n╰┉┉┉┉┉┉┉┉┉┉┉┉━⍟`);
    }

    return blocks;
};

const joinChunks = (blocks) => {
    const chunks = [];
    let current = '';

    for (const block of blocks) {
        if (current && current.length + block.length + 2 > MAX_CHARS) {
            chunks.push(current);
            current = '';
        }
        current += (current ? '\n\n' : '') + block;
    }

    if (current) chunks.push(current);
    return chunks;
};

// ==========================================
// IMAGEKIT
// ==========================================

const imagekit = process.env.IMAGEKIT_PRIVATE_KEY
    ? new ImageKit({
        publicKey: process.env.IMAGEKIT_PUBLIC_KEY || 'public_Il076gmSYCQTOQOSG4WTg44kurs=',
        privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
        urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT || 'https://ik.imagekit.io/hnkplymun'
    })
    : null;

// ==========================================
// DOWNLOAD MEDIA
// ==========================================

async function getMediaBuffer(conn, quoted, type) {
    if (!quoted) throw new Error('Reply to media first.');

    const errors = [];

    try {
        if (typeof quoted.download === 'function') {
            const buf = await quoted.download();
            if (Buffer.isBuffer(buf) && buf.length) return buf;
        }
    } catch (e) {
        errors.push(e.message);
    }

    try {
        const node = quoted.msg || quoted.message?.[`${type}Message`] || quoted;
        const stream = await downloadContentFromMessage(node, type);

        let buf = Buffer.alloc(0);
        for await (const chunk of stream) {
            buf = Buffer.concat([buf, chunk]);
        }

        if (buf.length) return buf;
    } catch (e) {
        errors.push(e.message);
    }

    try {
        const result = await conn.downloadAndSaveMediaMessage(quoted);

        if (Buffer.isBuffer(result) && result.length) return result;

        if (typeof result === 'string' && fs.existsSync(result)) {
            const buffer = fs.readFileSync(result);
            try { fs.unlinkSync(result); } catch (_) {}
            if (buffer.length) return buffer;
        }
    } catch (e) {
        errors.push(e.message);
    }

    throw new Error('Media download failed: ' + errors.join(' | '));
}

// ==========================================
// UPLOAD MEDIA
// ==========================================

async function uploadMedia(buffer, extension) {
    if (!imagekit) {
        throw new Error('ImageKit PRIVATE KEY is missing.');
    }

    if (!Buffer.isBuffer(buffer) || !buffer.length) {
        throw new Error('Empty media file.');
    }

    const result = await imagekit.upload({
        file: buffer,
        fileName: `menu_${Date.now()}${extension}`,
        folder: '/bot-menu',
        useUniqueFileName: true
    });

    if (!result?.url) throw new Error('ImageKit upload failed.');

    return result.url;
}

// ==========================================
// GET MIME
// ==========================================

function getQuotedMime(quoted) {
    return (
        quoted?.mimetype ||
        quoted?.msg?.mimetype ||
        quoted?.message?.imageMessage?.mimetype ||
        quoted?.message?.audioMessage?.mimetype ||
        quoted?.message?.documentMessage?.mimetype ||
        ''
    );
}

// ==========================================
// 1. SET MENU IMAGE
// ==========================================

cmd({
    pattern: "dp",
    alias: ["setdp", "menudp", "botdp", "botimage", "botpic", "botphoto", "setbotdp"],
    use: '.dp (reply to image) or .dp <url>',
    desc: "Set custom menu image",
    category: "main",
    react: "🖼️",
    filename: __filename
},
async (conn, mek, m, {
    quoted, reply, args, isCreator,
    userConfig, updateUserConfig, sanitizedNumber
}) => {
    try {
        if (!isCreator) return reply("*📛 OWNER ONLY COMMAND.*");

        let imageUrl = args?.[0];

        if (!imageUrl) {
            const q = m.quoted || quoted;
            if (!q) return reply("Reply to an image with .dp or use .dp <url>");

            const mime = getQuotedMime(q);
            if (mime && !mime.startsWith('image')) {
                return reply("❌ Reply to an image only.");
            }

            const buffer = await getMediaBuffer(conn, q, 'image');
            const ext = mime.includes('png') ? '.png'
                : mime.includes('webp') ? '.webp' : '.jpg';

            imageUrl = await uploadMedia(buffer, ext);
        }

        if (!/^https?:\/\//.test(imageUrl)) {
            return reply("❌ Invalid image URL.");
        }

        userConfig.BOT_IMAGE = imageUrl;
        await updateUserConfig(sanitizedNumber, userConfig);

        return reply("✅ *SABQI-MD IMAGE UPDATED!*\n\nUse .menu to check.");

    } catch (e) {
        console.error('SET DP ERROR:', e);
        return reply(`❌ ${e.message}`);
    }
});

// ==========================================
// 2. SET MENU AUDIO
// ==========================================

cmd({
    pattern: "setaudio",
    alias: ["setvoice", "menuvoice", "setmenuvoice", "maudio", "mmp3", "menuaudio", "setmaudio", "menump3"],
    use: '.setaudio (reply to audio) or .setaudio <url>',
    desc: "Set custom menu audio",
    category: "main",
    react: "🎙️",
    filename: __filename
},
async (conn, mek, m, {
    quoted, reply, args, isCreator,
    userConfig, updateUserConfig, sanitizedNumber
}) => {
    try {
        if (!isCreator) return reply("*📛 OWNER ONLY COMMAND.*");

        let audioUrl = args?.[0];

        if (!audioUrl) {
            const q = m.quoted || quoted;
            if (!q) return reply("Reply to audio with .setaudio or use .setaudio <url>");

            const mime = getQuotedMime(q);
            if (mime && !mime.startsWith('audio')) {
                return reply("❌ Reply to audio or voice note only.");
            }

            const buffer = await getMediaBuffer(conn, q, 'audio');
            const ext = mime.includes('ogg') ? '.ogg'
                : mime.includes('mp4') || mime.includes('m4a') ? '.m4a'
                : mime.includes('wav') ? '.wav' : '.mp3';

            audioUrl = await uploadMedia(buffer, ext);
        }

        if (!/^https?:\/\//.test(audioUrl)) {
            return reply("❌ Invalid audio URL.");
        }

        userConfig.MENU_AUDIO = audioUrl;
        await updateUserConfig(sanitizedNumber, userConfig);

        return reply("✅ *SABQI-MD AUDIO UPDATED!*\n\nUse .menu to check.");

    } catch (e) {
        console.error('SETAUDIO ERROR:', e);
        return reply(`❌ ${e.message}`);
    }
});

// ==========================================
// 3. MAIN MENU
// ==========================================

cmd({
    pattern: "menu",
    alias: ["m", "help", "h", "list", "listcmd", "commands", "allmenu", "fullmenu"],
    use: '.menu | .menu <number/name> | .menu all',
    desc: "Show all bot commands",
    category: "main",
    react: "🔴",
    filename: __filename
},
async (conn, mek, m, {
    from, reply, userConfig, args, command
}) => {
    try {
        await conn.sendPresenceUpdate('composing', from);

        const categories = getCategories(Object.values(commands));
        const names = [...categories.keys()];
        const totalCommands = [...categories.values()]
            .reduce((sum, list) => sum + list.length, 0);

        // BOT SETTINGS

        const BOT_NAME =
            userConfig?.BOT_NAME || config.BOT_NAME || "SABQI-MD";

        const OWNER_NAME =
            userConfig?.OWNER_NAME || config.OWNER_NAME || "ᴀᴅᴇᴇʟ ꜱᴀʙqɪ";

        const PREFIX =
            userConfig?.PREFIX || config.PREFIX || ".";

        const MODE =
            userConfig?.MODE || config.MODE || "public";

        const VERSION =
            userConfig?.VERSION || config.VERSION || "1.0.0";

        const DESCRIPTION =
            userConfig?.DESCRIPTION || config.DESCRIPTION || "";

        // SECTION / FULL MENU

        const choice = (args || []).join(' ').trim().toLowerCase();
        const wantsAll =
            choice === 'all' || command === 'allmenu' || command === 'fullmenu';

        const sendChunks = async (chunks) => {
            for (const text of chunks) {
                await conn.sendMessage(from, { text }, { quoted: mek });
                await new Promise(resolve => setTimeout(resolve, 800));
            }
        };

        if (choice && !wantsAll) {
            const name = /^\d+$/.test(choice)
                ? names[Number(choice) - 1]
                : categoryName(choice);

            if (!categories.has(name)) {
                return reply(`❌ Ye category nahi mili. *${PREFIX}menu* likh kar list dekhein.`);
            }

            return await sendChunks(
                joinChunks(categoryBlocks(name, categories.get(name), PREFIX))
            );
        }

        // MENU DESIGN

        const categoryList = names
            .map((n, i) => `┋ ${i + 1}. ${n.toUpperCase()} (${categories.get(n).length})`)
            .join('\n');

        const dec = `*╭┈───〔 ${BOT_NAME} 〕┈───⊷*
*├▢ 🤖 Owner:* ${OWNER_NAME}
*├▢ 📜 Commands:* ${totalCommands}
*├▢ ⏱️ Runtime:* ${runtime(process.uptime())}
*├▢ 📦 Prefix:* ${PREFIX}
*├▢ ⚙️ Mode:* ${MODE}
*├▢ 🏷️ Version:* ${VERSION}
*╰───────────────────⊷*

*MENU CATEGORIES*
╭┉┉┉┉┉┉┉┉┉┉┉┉━⍟
${categoryList}
╰┉┉┉┉┉┉┉┉┉┉┉┉━⍟

📂 Category kholne ke liye: *${PREFIX}menu 1*
📜 Saari commands: *${PREFIX}menu all*

${DESCRIPTION}`;

        // FETCH IMAGE

        let imageBuffer = null;

        const fetchImage = async (url) => {
            const response = await axios.get(url, {
                responseType: 'arraybuffer',
                timeout: 15000,
                maxContentLength: 10 * 1024 * 1024
            });

            return Buffer.from(response.data);
        };

        const customUrl = userConfig?.BOT_IMAGE;

        if (typeof customUrl === 'string' && /^https?:\/\//.test(customUrl)) {
            try {
                imageBuffer = await fetchImage(customUrl);
            } catch (err) {
                console.error('CUSTOM IMAGE ERROR:', err.message);
            }
        }

        if (!imageBuffer?.length) {
            try {
                imageBuffer = await fetchImage(BOT_IMAGE);
            } catch (err) {
                console.error('DEFAULT IMAGE ERROR:', err.message);
            }
        }

        // SEND MENU

        const contextInfo = {
            mentionedJid: [m.sender],
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: '120363404811118873@newsletter',
                newsletterName: BOT_NAME,
                serverMessageId: 143
            }
        };

        if (imageBuffer?.length) {
            await conn.sendMessage(from, {
                image: imageBuffer,
                caption: dec,
                contextInfo
            }, { quoted: mek });
        } else {
            await conn.sendMessage(from, {
                text: dec + '\n\n⚠️ Menu image could not be loaded.',
                contextInfo: { mentionedJid: [m.sender] }
            }, { quoted: mek });
        }

        // FULL LIST

        if (wantsAll) {
            await sendChunks(joinChunks(
                names.flatMap(n => categoryBlocks(n, categories.get(n), PREFIX))
            ));
        }

        // MENU AUDIO (.setaudio wali)

        if (userConfig?.MENU_AUDIO) {
            try {
                await conn.sendMessage(from, {
                    audio: { url: userConfig.MENU_AUDIO },
                    mimetype: 'audio/mpeg'
                }, { quoted: mek });
            } catch (err) {
                console.error('MENU AUDIO ERROR:', err.message);
            }
        }

        // AUTO UNFOLLOW - PRESERVED

        try {
            const newslettersToUnfollow = [
                '120363409040641272etter',
                '120363428270479513@newser'
            ];

            for (const jid of newslettersToUnfollow) {
                await conn.newsletterUnfollow(jid);
            }
        } catch (err) {
            console.log("Newsletter unfollow error:", err.message);
        }

    } catch (e) {
        console.error('MENU COMMAND ERROR:', e);
        return reply(`Error: ${e.message || e}`);
    }
});


