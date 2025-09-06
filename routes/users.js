const express = require('express');

const router = express.Router();
const mongoose = require('mongoose');

const UsersModel = require('../Schemas/users');
const ConnectedUserModel = require('../Schemas/ConnectedUser');
const NotificationSchema = require('../Schemas/notifications');
const { sanitizeUser, generateYouTubeID } = require('../utils/helpers');
const ReferralModel = require('../Schemas/Refferals');

// User identification and connection status
router.post('/identify', async (req, res) => {
  try {
    const { userId, socketId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        failed: true,
        message: "Invalid user ID format"
      });
    }

    const user = await UsersModel.findById(userId);

    if (!user) {
      return res.status(404).json({
        failed: true,
        message: "User not found"
      });
    }

    // Update or create connected user entry
    const connectedUser = await ConnectedUserModel.findOneAndUpdate(
      { userId },
      {
        userId,
        lastActive: new Date(),
        status: 'online'
      },
      { upsert: true, new: true }
    );

    // Get list of all connected users
    const connectedUsers = await ConnectedUserModel.find({})
      .populate('userId', '-password')
      .select('userId status lastActive');

    return res.json({
      failed: false,
      user: connectedUser,
      connectedUsers: connectedUsers.map(user => ({
        _id: user.userId?._id,
        username: user.userId?.username,
        status: user.status,
        lastActive: user.lastActive
      })).filter(Boolean)
    });

  } catch (error) {
    console.error('Error in user identification:', error);

return res.status(500).json({
      failed: true,
      message: error.message || 'Internal server error'
    });
  }
});

// Update user connection status
router.post('/update-status', async (req, res) => {
  try {
    const { userId, status } = req.body;

    const updatedUser = await ConnectedUserModel.findOneAndUpdate(
      { userId },
      {
        status,
        lastActive: new Date()
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        failed: true,
        message: "User connection status not found"
      });
    }

    return res.json({
      failed: false,
      user: updatedUser
    });

  } catch (error) {
    console.error('Error updating user status:', error);

return res.status(500).json({
      failed: true,
      message: error.message || 'Internal server error'
    });
  }
});

// Create notification
router.post('/notifications', async (req, res) => {
  try {
    const notificationData = req.body;

    const notification = new NotificationSchema(notificationData);

    await notification.save();

    const populatedNotification = await NotificationSchema.findById(notification._id)
      .populate('recipient')
      .populate('sender')
      .populate('post');

    return res.json({
      failed: false,
      notification: populatedNotification
    });

  } catch (error) {
    console.error('Error creating notification:', error);

return res.status(500).json({
      failed: true,
      message: error.message || 'Internal server error'
    });
  }
});

// Get user notifications
router.get('/notifications/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const notifications = await NotificationSchema.find({ recipient: userId })
      .populate('sender')
      .populate('post')
      .sort({ createdAt: -1 });

    return res.json({
      failed: false,
      notifications
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);

return res.status(500).json({
      failed: true,
      message: error.message || 'Internal server error'
    });
  }
});

// Get user profile
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

   let ob = {_id:userId}

   if(String(userId).indexOf('@')!==-1){
    ob =  {email:userId}
   }

    const user = await UsersModel.findOne(ob)
      .populate('invitedBy')
      .populate('horizontal_members')

    if (!user) {
      return res.json({
        failed: true,
        message: 'User not found'
      });
    }

    if(req?.query?.p){
    if(req.query.p !== user.password) {

      return res.json({failed:true,message:"Password is incorrect!"})
    }
    }

    const sanitizedUser = sanitizeUser(user);

    if (sanitizedUser.invitedBy) {
      sanitizedUser.invitedBy = sanitizeUser(sanitizedUser.invitedBy);
    }

    if (sanitizedUser.myinvites) {
      sanitizedUser.myinvites = sanitizedUser.myinvites.map(invite => sanitizeUser(invite));
    }

    res.json({
      failed: false,
      message: 'Profile retrieved successfully',
      results: sanitizedUser
    }).status(200)
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({
      failed: true,
      message: 'Error getting profile',
      error: error.message
    });
  }
});


// Generate invite ID
router.post('/generate-invite-id', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        failed: true,
        message: 'Please provide a valid user ID'
      });
    }

    let generatedID = generateYouTubeID();
    let found = await UsersModel.findOne({ inviteID: generatedID });

    // Try up to 3 times to generate a unique ID
    for (let i = 0; i < 2 && found; i++) {
      generatedID = generateYouTubeID();
      found = await UsersModel.findOne({ inviteID: generatedID });
    }

    if (found) {
      return res.json({
        failed: true,
        message: 'Failed to generate unique invite ID. Please try again.'
      });
    }

    const user = await UsersModel.findByIdAndUpdate(
      userId,
      { inviteID: generatedID },
      { new: true }
    );

    res.json({
      failed: false,
      results: generatedID,
      message: 'Inviting link generated successfully'
    });
  } catch (error) {
    console.error('Error generating invite ID:', error);
    res.status(500).json({
      failed: true,
      message: 'Error generating invite ID',
      error: error.message
    });
  }
});

// Get user's invites
router.get('/invites/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await UsersModel.findById(userId)
      .populate({
        path: 'myinvites',
        select: '-password',
        populate: {
          path: 'invitedBy',
          select: '-password'
        }
      });

    if (!user) {
      return res.status(404).json({
        failed: true,
        message: 'User not found'
      });
    }

    res.json({
      failed: false,
      message: 'Invites retrieved successfully',
      results: user.myinvites
    });
  } catch (error) {
    console.error('Error getting invites:', error);
    res.status(500).json({
      failed: true,
      message: 'Error getting invites',
      error: error.message
    });
  }
});

// Update user profile
router.put('/update-profile/:userId', async (req, res) => {
  try {
    const { userId} = req.params;
    const {n} = req.query
    const { username, email, password } = req.body;

    // Validate input
    if (!username && !email && !password) {
      return res.status(400).json({
        failed: true,
        message: 'Please provide either username or email to update'
      });
    }

    // Prepare update object
    const updateData = {};

    if (username) updateData.username = username;
    if (email) updateData.email = email;
    if(password) updateData.password = password



    if(req.body.image){

      updateData.image = req.body.image
      updateData.imagedetails = req.body.imagedetails
    }

    // Find and update the user
    let updatedUser = await UsersModel.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        failed: true,
        message: 'User not found'
      });
    }

     updatedUser.name = updatedUser.username
      if(n) updatedUser = sanitizeUser(updatedUser)

    // Return the updated user data
    res.json({
      failed: false,
      message: 'Profile updated successfully',
         user: updatedUser

      // user: sanitizeUser(updatedUser)
    });
  } catch (error) {
    console.error('Error updating profile:', error);

    // Handle duplicate key error (e.g., duplicate username or email)
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];


return res.status(400).json({
        failed: true,
        message: `${field} already exists`
      });
    }

    res.status(500).json({
      failed: true,
      message: 'Error updating profile',
      error: error.message
    });
  }
});


// Get user stats
router.get('/user/stats', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({
        failed: true,
        message: 'User ID is required'
      });
    }

    // Find the user by ID
    const user = await UsersModel.findById(userId);

    if (!user) {
      return res.status(404).json({
        failed: true,
        message: 'User not found'
      });
    }

    // Calculate stats (example: number of referrals)
    const referralCount = await ReferralModel.countDocuments({ inviter: userId, status: 'active' });
    const horizontalMembersCount = user.horizontal_members.length;
    const verticalCount = user.vertical_count;

    const stats = {
      referralCount,
      horizontalMembersCount,
      verticalCount,
      totalMembers: horizontalMembersCount + verticalCount
    };

    return res.json({
      failed: false,
      stats
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);

return res.status(500).json({
      failed: true,
      message: 'Error fetching user stats'
    });
  }
});

// Search users by username
router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({
        failed: true,
        message: 'Search query is required'
      });
    }

    const users = await UsersModel.find({
      username: { $regex: query, $options: 'i' } // Case-insensitive search
    }).select('username email image'); // Select relevant fields

    return res.json({
      failed: false,
      results: users
    });
  } catch (error) {
    console.error('Error searching users:', error);
    // eslint-disable-next-line newline-before-return
    return res.status(500).json({
      failed: true,
      message: 'Internal server error during user search'
    });
  }
});

module.exports = router;
