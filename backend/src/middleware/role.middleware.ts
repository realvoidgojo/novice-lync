import { Request, Response, NextFunction } from 'express';

export const roleMiddleware = (allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // We assume authMiddleware has already run and populated req.user
    const user = (req as any).user;

    if (!user) {
      return res.status(401).json({ message: 'Unauthorized: User not found' });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({ 
        message: `Forbidden: Requires one of these roles: ${allowedRoles.join(', ')}` 
      });
    }

    next();
  };
};
