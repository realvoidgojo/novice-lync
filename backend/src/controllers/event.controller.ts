import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const getAllEvents = async (req: Request, res: Response): Promise<void> => {
  try {
    const events = await prisma.event.findMany({
      orderBy: { date: 'asc' },
      include: {
        creator: {
          select: {
            fullName: true,
            avatar: true,
            department: true,
            year: true,
            githubUsername: true
          }
        },
        _count: {
          select: { attendees: true }
        }
      }
    });
    res.json(events);
  } catch (error) {
    console.error('Get All Events Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const createEvent = async (req: any, res: Response): Promise<void> => {
  try {
    const { 
      orgName, 
      name, 
      location, 
      date, 
      venue, 
      isFree, 
      price, 
      websiteUrl 
    } = req.body;
    const userId = req.user.id;

    if (!orgName || !name || !location || !date || !venue || !websiteUrl) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    // URL Validation
    try {
      new URL(websiteUrl);
    } catch (err) {
      res.status(400).json({ error: 'Invalid Website URL format' });
      return;
    }

    const event = await prisma.event.create({
      data: {
        orgName,
        name,
        location,
        date: new Date(date),
        venue,
        isFree: Boolean(isFree),
        price: isFree ? null : Number(price),
        websiteUrl,
        creatorId: userId
      }
    });

    res.status(201).json(event);
  } catch (error) {
    console.error('Create Event Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteEvent = async (req: any, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const event = await prisma.event.findUnique({
      where: { id }
    });

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    // Security Check: Creator or Admin
    if (event.creatorId !== userId && userRole !== 'ADMIN') {
      res.status(403).json({ error: 'Unauthorized to delete this event' });
      return;
    }

    await prisma.event.delete({
      where: { id }
    });

    res.status(204).send();
  } catch (error) {
    console.error('Delete Event Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const joinEvent = async (req: any, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const event = await prisma.event.findUnique({
      where: { id }
    });

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    const existingAttendee = await prisma.eventAttendee.findUnique({
      where: {
        userId_eventId: {
          userId,
          eventId: id
        }
      }
    });

    if (existingAttendee) {
      res.status(400).json({ error: 'You have already joined this event' });
      return;
    }

    const attendee = await prisma.eventAttendee.create({
      data: {
        userId,
        eventId: id
      }
    });

    res.status(201).json(attendee);
  } catch (error) {
    console.error('Join Event Error:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
