const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const aiRateLimit = require('../middleware/aiRateLimit');
const {
  createGraph, getGraphs, getGraph, updateGraph, deleteGraph,
  getGraphByProgram, generateAIGraph, getLearningPath, addNode, addEdge, removeNode,
} = require('../controllers/knowledgeGraphController');

router.use(protect);

router.get('/by-program/:programId', getGraphByProgram);
router.post('/generate', aiRateLimit,
  [body('programId').notEmpty(), body('graduateProfileId').notEmpty()],
  validate,
  generateAIGraph
);
router.get('/:id/learning-path', getLearningPath);

router.route('/')
  .get(getGraphs)
  .post(
    [body('programId').notEmpty().withMessage('Program ID is required')],
    validate,
    createGraph
  );

router.route('/:id')
  .get(getGraph)
  .put(updateGraph)
  .delete(deleteGraph);

router.post('/:id/nodes', [body('id').notEmpty(), body('label').notEmpty()], validate, addNode);
router.post('/:id/edges', [body('source').notEmpty(), body('target').notEmpty()], validate, addEdge);
router.delete('/:id/nodes/:nodeId', removeNode);

module.exports = router;
