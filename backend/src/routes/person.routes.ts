import { Router } from 'express';
import { prisma } from '../config/database';
import { logger } from '../config/logger';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import FormData from 'form-data';
import axios from 'axios';

const router = Router();

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'persons');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `person-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes (jpeg, jpg, png)'));
    }
  },
});

// GET /api/persons - Get all known persons
router.get('/', async (req, res) => {
  try {
    const persons = await prisma.knownPerson.findMany({
      include: {
        photos: true,
        _count: {
          select: { detections: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(persons);
  } catch (error: any) {
    logger.error('Error fetching persons:', error);
    res.status(500).json({ error: 'Error al obtener personas' });
  }
});

// GET /api/persons/:id - Get a specific person
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const person = await prisma.knownPerson.findUnique({
      where: { id },
      include: {
        photos: true,
        detections: {
          orderBy: { timestamp: 'desc' },
          take: 10,
          include: {
            camera: true,
          },
        },
      },
    });

    if (!person) {
      return res.status(404).json({ error: 'Persona no encontrada' });
    }

    res.json(person);
  } catch (error: any) {
    logger.error('Error fetching person:', error);
    res.status(500).json({ error: 'Error al obtener persona' });
  }
});

// POST /api/persons - Create a new known person
router.post('/', async (req, res) => {
  try {
    const { name, relationship } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }

    const person = await prisma.knownPerson.create({
      data: {
        name,
        relationship: relationship || null,
      },
    });

    logger.info(`Created new person: ${person.name} (${person.id})`);
    res.status(201).json(person);
  } catch (error: any) {
    logger.error('Error creating person:', error);
    res.status(500).json({ error: 'Error al crear persona' });
  }
});

// PUT /api/persons/:id - Update a person
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, relationship } = req.body;

    const person = await prisma.knownPerson.update({
      where: { id },
      data: {
        name,
        relationship,
      },
    });

    logger.info(`Updated person: ${person.name} (${person.id})`);
    res.json(person);
  } catch (error: any) {
    logger.error('Error updating person:', error);
    res.status(500).json({ error: 'Error al actualizar persona' });
  }
});

// DELETE /api/persons/:id - Delete a person
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Delete from ML service first
    const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    try {
      await axios.delete(`${mlServiceUrl}/api/train/face/${id}`);
    } catch (mlError) {
      logger.warn(`Could not remove person from ML service: ${mlError}`);
    }

    // Delete from database (photos will be cascade deleted)
    await prisma.knownPerson.delete({
      where: { id },
    });

    logger.info(`Deleted person: ${id}`);
    res.json({ success: true });
  } catch (error: any) {
    logger.error('Error deleting person:', error);
    res.status(500).json({ error: 'Error al eliminar persona' });
  }
});

// POST /api/persons/:id/photos - Upload photos for a person and train model
router.post('/:id/photos', upload.array('photos', 10), async (req, res) => {
  try {
    const { id } = req.params;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No se proporcionaron fotos' });
    }

    // Verify person exists
    const person = await prisma.knownPerson.findUnique({
      where: { id },
    });

    if (!person) {
      return res.status(404).json({ error: 'Persona no encontrada' });
    }

    // Save photo records to database
    const photoRecords = await Promise.all(
      files.map((file) =>
        prisma.photo.create({
          data: {
            url: `/uploads/persons/${file.filename}`,
            personId: id,
          },
        })
      )
    );

    logger.info(`Uploaded ${files.length} photos for person ${person.name}`);

    // Train ML model with the new photos
    try {
      const mlServiceUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
      const formData = new FormData();

      // Add all photos to form data
      files.forEach((file) => {
        formData.append('files', fs.createReadStream(file.path), file.filename);
      });

      await axios.post(
        `${mlServiceUrl}/api/train/face?person_id=${id}`,
        formData,
        {
          headers: formData.getHeaders(),
        }
      );

      logger.info(`Successfully trained model for person ${person.name}`);
    } catch (mlError: any) {
      logger.error('Error training ML model:', mlError.response?.data || mlError);
      return res.status(500).json({
        error: 'Fotos guardadas pero error al entrenar modelo',
        details: mlError.response?.data || mlError.message,
      });
    }

    res.status(201).json({
      success: true,
      photos: photoRecords,
      message: `${files.length} fotos subidas y modelo entrenado correctamente`,
    });
  } catch (error: any) {
    logger.error('Error uploading photos:', error);
    res.status(500).json({ error: 'Error al subir fotos' });
  }
});

// DELETE /api/persons/:personId/photos/:photoId - Delete a specific photo
router.delete('/:personId/photos/:photoId', async (req, res) => {
  try {
    const { personId, photoId } = req.params;

    const photo = await prisma.photo.findUnique({
      where: { id: photoId },
    });

    if (!photo || photo.personId !== personId) {
      return res.status(404).json({ error: 'Foto no encontrada' });
    }

    // Delete file from disk
    const filePath = path.join(process.cwd(), photo.url);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    await prisma.photo.delete({
      where: { id: photoId },
    });

    logger.info(`Deleted photo ${photoId} for person ${personId}`);
    res.json({ success: true });
  } catch (error: any) {
    logger.error('Error deleting photo:', error);
    res.status(500).json({ error: 'Error al eliminar foto' });
  }
});

export default router;
