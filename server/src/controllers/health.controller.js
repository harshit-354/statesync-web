import mongoose from 'mongoose';

export function getHealth(req, res) {
  // readyState 1 = connected. Reporting it lets us see at a glance whether
  // the API is up but the database isn't.
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
  });
}
