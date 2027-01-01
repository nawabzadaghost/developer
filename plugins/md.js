const { cmd } = require('../command');

cmd({
    pattern: "qadeer",
    alias: ["md", "mdvideo", "botvideo", "deployvideo"],
    desc: "ꜱᴀʙqɪ-ᴍᴅ bot deploy video command",
    react: "🎥",
    filename: __filename
},
async (conn, mek, m, { from, q, reply }) => {
    try {
        console.log("🎥 ꜱᴀʙqɪ-ᴍᴅ deploy video command triggered!");
        await reply("🎥 *ꜱᴀʙqɪ-ᴍᴅ bot lagane ka tarika batane wali video bhej raha hai...*");

        const autoVideoLinks = [
            "https://files.catbox.moe/ns1slt.mp4",
        ];

        const videoUrl = autoVideoLinks[Math.floor(Math.random() * autoVideoLinks.length)];

        // 1. Pehla Message: Video Setup Guide (Pair Code Link ke sath)
        await conn.sendMessage(
            from,
            {
                video: { url: videoUrl },
                caption: `🎬 *ꜱᴀʙqɪ-ᴍᴅ BOT SETUP GUIDE*\n\n✨ *Bot lagane ka poora tarika video mein dekhein.*\n\n🔗 *Pair Code Nikalne Ke Liye Website Link:*\n\n\n🔥 **ᴘᴏᴡᴇʀᴇᴅ ʙʏ ꜱᴀʙqɪ-ᴍᴅ**`
            },
            { quoted: mek }
        );

        // 2. Dusra Message: YouTube Channel Updates Message
        await conn.sendMessage(
            from,
            {
                text: `📺 *OFFICIAL YOUTUBE CHANNEL*\n\n📢 *Bot ki tamam new updates, tutorials aur new features ab isi Official YouTube Channel par milenge!*\n\n🔔 *Tamam new updates ke liye channel ko zaroor subscribe karein:*\n\n🔗 *YouTube Link:*\n\n\n🔥 **ᴘᴏᴡᴇʀᴇᴅ ʙʏ ꜱᴀʙqɪ-ᴍᴅ**`
            },
            { quoted: mek }
        );

    } catch (error) {
        console.error('ERROR:', error);
        return reply(`❌ Error aa gaya: ${error.message}`);
    }
});
    
