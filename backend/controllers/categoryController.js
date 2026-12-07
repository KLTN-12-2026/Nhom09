import Category from '../models/Category.js';
import { invalidateMenuCache } from './aiController.js';

const createSlug = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).lean();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, description, image, icon, color } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ message: 'Tên danh mục là bắt buộc' });
    }

    const baseSlug = createSlug(name) || `danh-muc-${Date.now()}`;
    const exists = await Category.findOne({ slug: baseSlug });

    const category = await Category.create({
      name: name.trim(),
      slug: exists ? `${baseSlug}-${Date.now()}` : baseSlug,
      description,
      image,
      icon,
      color,
    });

    invalidateMenuCache();

    const io = req.app.get('io');
    if (io) io.emit('categoryAdded', category);

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

