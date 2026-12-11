"use strict";
// embed color
Object.defineProperty(exports, "__esModule", { value: true });
exports.voice = exports.mental = exports.main = exports.posting = exports.desk = exports.info = exports.embedColor = void 0;
exports.embedColor = 0xff99e9;
// information channels
exports.info = {
    Welcome: {
        description: "Welcome messages for new members.",
        channelId: "1551550700373278801"
    },
    Mail: {
        description: "Server updates and important notices.",
        channelId: "1551550700373278801"
    },
    Rules: {
        description: "Server rules.",
        channelId: "1551550700373278801"
    },
    Partners: {
        description: "Server partners.",
        channelId: "1551550700373278801"
    },
    Boosts: {
        description: "Server booster messages.",
        channelId: "1551550700373278801"
    },
    Updates: {
        description: "Development updates for Nagomi bot",
        channelId: "1551550700373278801"
    }
};
// staff desk channels
exports.desk = {
    Guide: {
        description: "Server guide.",
        channelId: "1461753198132859083"
    },
    Tickets: {
        description: "Open a ticket to talk to staff or apply for staff roles.",
        channelId: "1461377727994138664"
    }
};
// posting channels
exports.posting = {
    Positivity: {
        description: "Daily positive messages.",
        channelId: "1464960108046979235"
    },
    Polls: {
        description: "Weekly server poll.",
        channelId: "1558061023888412792"
    }
};
// main channels
exports.main = {
    Levels: {
        description: "Member level notifications.",
        channelId: "1460998884267655310"
    },
    Intro: {
        description: "Post an introduction about yourself.",
        channelId: "1461227116103335996"
    },
    Chat: {
        description: "Nagomi general conversation channel.",
        channelId: "1376928550371725422"
    },
    Counting: {
        description: "Server counting.",
        channelId: "1461590258922553475"
    },
    Media: {
        description: "Post images and/or other forms of media (must follow server rules).",
        channelId: "1461026632037830882"
    },
    Selfies: {
        description: "Post a selfie (must follow server rules).",
        channelId: "1464976842514759772"
    },
    Bump: {
        description: "Help the server grow by bumping the listing.",
        channelId: "1461219219608965132"
    },
    Wordle: {
        description: "Complete the daily wordle.",
        channelId: "1463488288978505799"
    },
    Bots: {
        description: "Use bot commands.",
        channelId: "1461037430009368650"
    }
};
// mental channels
exports.mental = {
    placeholder: {
        description: "Placeholder",
        channelId: ""
    }
};
// voice channels
exports.voice = {
    Hangout: {
        description: "General voice channel.",
        channelId: "1551878057042645053"
    },
    Stream: {
        description: "Streaming events take place here, also may stream games with friends.",
        channelId: "1551878454264336394"
    },
    Lofi: {
        description: "24/7 lofi music radio.",
        channelId: "1490994958121832458"
    }
};
