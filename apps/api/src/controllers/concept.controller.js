const KnowledgeConcept = require('../models/KnowledgeConcept');

async function listConcepts(req, res, next) {
  try {
    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    const concepts = await KnowledgeConcept.find(filter)
      .populate('prerequisites', 'name subject')
      .sort({ subject: 1, name: 1 });

    const nodes = concepts.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      subject: c.subject,
      description: c.description,
      difficultyWeight: c.difficultyWeight,
      prerequisites: (c.prerequisites || []).map((p) => ({
        id: p._id.toString(),
        name: p.name,
      })),
    }));

    const edges = [];
    for (const c of concepts) {
      for (const pre of c.prerequisites || []) {
        edges.push({
          from: pre._id.toString(),
          to: c._id.toString(),
        });
      }
    }

    return res.status(200).json({ concepts: nodes, nodes, edges });
  } catch (err) {
    return next(err);
  }
}

async function createConcept(req, res, next) {
  try {
    const { name, subject, description, prerequisites, difficultyWeight } = req.body;
    const concept = await KnowledgeConcept.create({
      name,
      subject,
      description: description || '',
      prerequisites: prerequisites || [],
      difficultyWeight: difficultyWeight || 1,
      createdBy: req.user._id,
    });
    return res.status(201).json({ concept });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Concept already exists in this subject' });
    }
    return next(err);
  }
}

module.exports = { listConcepts, createConcept };
