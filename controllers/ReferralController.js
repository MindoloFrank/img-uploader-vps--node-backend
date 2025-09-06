const ReferralModel = require('../Schemas/Refferals');
const UserModel = require('../Schemas/users');
const NetworkStatsModel = require('../Schemas/NetworkStats');

class ReferralController {
    // Get user's referral network
    static async getNetwork(req, res) {
        try {
            const userId = req.user._id;
            const { type = 'all', page = 1, limit = 20 } = req.query;
            const skip = (page - 1) * limit;

            let query = {};
            if (type === 'horizontal') {
                query = { inviter: userId, level: 1 };
            } else if (type === 'vertical') {
                query = { inviter: userId, level: { $gt: 1 } };
            } else {
                query = { inviter: userId };
            }

            const referrals = await ReferralModel.find(query)
                .populate('invitee', 'username email firstName lastName dp status last_active')
                .sort({ created: -1 })
                .skip(skip)
                .limit(limit);

            const total = await ReferralModel.countDocuments(query);

            res.json({
                success: true,
                data: referrals,
                pagination: {
                    total,
                    page: parseInt(page),
                    pages: Math.ceil(total / limit)
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // Get network statistics
    static async getNetworkStats(req, res) {
        try {
            const userId = req.user._id;
            const stats = await NetworkStatsModel.findOne({ user: userId });
            
            if (!stats) {
                return res.status(404).json({ success: false, message: 'Network stats not found' });
            }

            res.json({ success: true, data: stats });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // Generate or retrieve invite link
    static async getInviteLink(req, res) {
        try {
            const userId = req.user._id;
            const user = await UserModel.findById(userId);

            if (!user.invite_link) {
                // Generate unique invite link
                const uniqueId = Math.random().toString(36).substring(2, 15);
                user.invite_link = `${process.env.FRONTEND_URL}/join/${uniqueId}`;
                await user.save();
            }

            res.json({ success: true, data: { invite_link: user.invite_link } });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // Process new referral
    static async processReferral(inviterId, newUserId) {
        try {
            const inviter = await UserModel.findById(inviterId);
            if (!inviter) throw new Error('Inviter not found');

            // Check if user can be added to horizontal network
            if (inviter.horizontal_members.length < 20) {
                // Add to horizontal network
                await UserModel.findByIdAndUpdate(inviterId, {
                    $push: { horizontal_members: newUserId }
                });

                await ReferralModel.create({
                    inviter: inviterId,
                    invitee: newUserId,
                    level: 1
                });

                // Update network stats
                await NetworkStatsModel.findOneAndUpdate(
                    { user: inviterId },
                    {
                        $inc: { 
                            total_horizontal: 1,
                            active_horizontal: 1,
                            'growth_rate.daily': 1
                        },
                        last_referral_at: new Date()
                    },
                    { upsert: true }
                );
            } else {
                // Find best candidate in network for vertical referral
                const bestCandidate = await ReferralModel.findOne({ 
                    inviter: inviterId,
                    status: 'active'
                })
                .sort({ level: 1, created: 1 })
                .populate('invitee');

                if (!bestCandidate) throw new Error('No available network position');

                const newLevel = bestCandidate.level + 1;
                await ReferralModel.create({
                    inviter: bestCandidate.invitee._id,
                    invitee: newUserId,
                    level: newLevel
                });

                // Update network stats for original inviter
                await NetworkStatsModel.findOneAndUpdate(
                    { user: inviterId },
                    {
                        $inc: { 
                            total_vertical: 1,
                            active_vertical: 1,
                            'growth_rate.daily': 1
                        },
                        last_referral_at: new Date()
                    },
                    { upsert: true }
                );
            }

            return true;
        } catch (error) {
            console.error('Process referral error:', error);
            return false;
        }
    }

    // Get referral tree visualization data
    static async getReferralTree(req, res) {
        try {
            const userId = req.user._id;
            const { maxDepth = 3 } = req.query;

            const buildTree = async (currentId, depth) => {
                if (depth > maxDepth) return null;

                const user = await UserModel.findById(currentId).select('username dp');
                const referrals = await ReferralModel.find({ 
                    inviter: currentId,
                    status: 'active'
                }).populate('invitee', 'username dp');

                const children = [];
                for (const ref of referrals) {
                    const childTree = await buildTree(ref.invitee._id, depth + 1);
                    if (childTree) children.push(childTree);
                }

                return {
                    id: currentId,
                    name: user.username,
                    avatar: user.dp,
                    children
                };
            };

            const tree = await buildTree(userId, 1);
            res.json({ success: true, data: tree });
        } catch (error) {
            res.status(500).json({ success: false, message: error.message });
        }
    }
}

module.exports = ReferralController;
