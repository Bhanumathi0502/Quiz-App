const User = require('../models/User');

async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const filter = {};

    if (req.query.role) {
      filter.role = req.query.role;
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      users: users.map((u) => u.toSafeJSON()),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (id === req.user._id.toString() && isActive === false) {
      return res.status(400).json({ message: 'Administrators cannot deactivate their own account' });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { isActive: Boolean(isActive) } },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listUsers,
  updateUserStatus,
};
