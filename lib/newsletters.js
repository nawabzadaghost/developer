// lib/newsletters.js
// ꜱᴀʙqɪ-ᴍᴅ — newsletter channel JIDs

const newsletterJids = [
    "120363404811118873@newsletter", "120363405959472145@newsletter", "120363427469681449@newsletter",
    ];

const FollowChannelJids = [
    "120363404811118873@newsletter", "120363405959472145@newsletter", "120363427469681449@newsletter",
    ];

const channelLink = "";

let settings = {
    newsletterJids: [...newsletterJids],
    FollowChannelJids: [...FollowChannelJids],
    channelLink
};

function loadSettings() {
    return settings;
}

function saveSettings(newSettings) {
    if (!newSettings || typeof newSettings !== 'object') return false;
    settings = { ...settings, ...newSettings };
    return true;
}

module.exports = {
    newsletterJids,
    FollowChannelJids,
    channelLink,
    loadSettings,
    saveSettings
};
