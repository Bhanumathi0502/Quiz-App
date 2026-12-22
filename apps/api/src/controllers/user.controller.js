async function getMe(req, res) {
  return res.status(200).json({ user: req.user.toSafeJSON() });
}

async function updateProfile(req, res, next) {
  try {
    const { name, preferredLang, avatarUrl } = req.body;
    if (name !== undefined) req.user.name = name;
    if (preferredLang !== undefined) req.user.preferredLang = preferredLang;
    if (avatarUrl !== undefined) req.user.avatarUrl = avatarUrl;
    await req.user.save();

    return res.status(200).json({ user: req.user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMe,
  updateProfile,
};
