import Rubric from "../models/Rubric.js";
import { validateRubric } from "../validation/inputs.js";

export async function createRubric(req, res) {
  const { value, error } = validateRubric(req.body);
  if (error) return res.status(400).json({ error });
  res.status(201).json(await Rubric.create(value));
}

export async function listRubrics(req, res) {
  res.json(await Rubric.find().sort({ createdAt: -1 }).lean());
}
