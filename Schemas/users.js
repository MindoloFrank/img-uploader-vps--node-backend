const mongoose = require('mongoose');

let Schema = new mongoose.Schema({
    // Basic user info
    email: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    username: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    image: {
        type: String,
        default: null
    },
    platform: {
        type: String,
        default: null,
    },

    created: {
        type: Date,
        default: Date.now
    },

    updated: {
        type: Date,
        default: Date.now
    }
})

Schema.pre('save', function(next) {
    this.updated = new Date();
    next();
});

const UsersModel = mongoose.model('users', Schema);

module.exports = UsersModel;
