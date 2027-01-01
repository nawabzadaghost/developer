const config = require('../config');
const { cmd } = require('../command');
const { loadSettings, saveSettings } = require('../lib/newsletters');

cmd({
    pattern: "setchannel",
    alias: ["channelset", "setnews"],
    desc: "Update channel link or JID dynamically for menu and ping.",
    category: "owner",
    react: "⚙️",
    filename: __filename
},
async (conn, mek, m, { from, args, reply }) => {
    try {
        let input = args.join(" ").trim() || (m.quoted && m.quoted.text);
        if (!input) {
            return reply(
                `⚠️ Please provide a channel link or JID!\n\n` +
                `*Example 1:* .setchannel \n` +
                `*Example 2:* .setchannel 120363404811118873@newsletter`
            );
        }

        let newJid = "";
        let newLink = "";

        if (input.includes('whatsapp.com/channel/')) {
            newLink = input.trim();
            newJid = "120363404811118873@newsletter";
        } else if (input.endsWith('@newsletter')) {
            newJid = input.trim();
            newLink = `https://whatsapp.com/channel/${newJid.split('@')[0]}`;
        } else {
            return reply("❌ Invalid format! Provide a valid WhatsApp channel link or JID.");
        }

        let settings = loadSettings();

        settings.newsletterJids = ["120363404811118873@newsletter", "120363404811118873@newsletter"];
        settings.FollowChannelJids = ["120363404811118873@newsletter", "120363404811118873@newsletter"];
        settings.channelLink = newLink;

        if (saveSettings(settings)) {
            return reply(
                `✅ *Channel Successfully Updated!*\n\n` +
                `🔗 *JID:* \`${newJid}\`\n` +
                `🌐 *Link:* ${newLink}\n\n` +
                `Now .menu and .ping will automatically use this updated channel!`
            );
        } else {
            return reply("❌ Error occurred while saving settings.");
        }
    } catch (e) {
        console.error("Error in setchannel command:", e);
        reply(`⚠️ Error: ${e.message}`);
    }
});
                
