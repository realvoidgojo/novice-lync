import { Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const registerDeviceKey = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { deviceId, publicKey } = req.body;

    if (!deviceId || !publicKey) {
      return res.status(400).json({ error: "Device ID and Public Key are required" });
    }

    const deviceKey = await prisma.userDeviceKey.upsert({
      where: {
        userId_deviceId: {
          userId,
          deviceId
        }
      },
      update: {
        publicKey,
        lastSeenAt: new Date(),
        revokedAt: null
      },
      create: {
        userId,
        deviceId,
        publicKey
      }
    });

    res.json(deviceKey);
  } catch (error) {
    console.error('Register Device Key Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const saveKeyBackup = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const { publicKey, encryptedPrivateKey, kdfSalt, kdfIv, kdfIterations } = req.body;

    if (!publicKey || !encryptedPrivateKey || !kdfSalt || !kdfIv || !kdfIterations) {
      return res.status(400).json({ error: "Backup data and KDF params are required" });
    }

    const backup = await prisma.userKeyBackup.upsert({
      where: { userId },
      update: {
        publicKey,
        encryptedPrivateKey,
        kdfSalt,
        kdfIv,
        kdfIterations
      },
      create: {
        userId,
        publicKey,
        encryptedPrivateKey,
        kdfSalt,
        kdfIv,
        kdfIterations
      }
    });

    res.json(backup);
  } catch (error) {
    console.error('Save Key Backup Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getKeyBackup = async (req: any, res: Response) => {
  try {
    const userId = req.user.id;
    const backup = await prisma.userKeyBackup.findUnique({
      where: { userId }
    });

    if (!backup) {
      return res.status(404).json({ error: "Backup not found" });
    }

    res.json(backup);
  } catch (error) {
    console.error('Get Key Backup Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
