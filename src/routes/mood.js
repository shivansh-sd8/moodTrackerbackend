const express = require('express');
const Mood = require('../models/Mood');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, async (req, res) => {
  try {
    const { mood, date } = req.body;
    const userId = req.user.id;

    if (!mood) {
      return res.status(400).json({ error: 'Mood is required' });
    }

    const moodDate = date || new Date().toISOString().split('T')[0];

    const existingMood = await Mood.findOne({ userId, date: moodDate });

    if (existingMood) {
      existingMood.mood = mood;
      await existingMood.save();
      res.json({ message: 'Mood updated successfully', mood, date: moodDate });
    } else {
      const newMood = new Mood({ userId, mood, date: moodDate });
      await newMood.save();
      res.status(201).json({ message: 'Mood logged successfully', mood, date: moodDate });
    }
  } catch (error) {
    console.error('Mood logging error:', error);
    res.status(500).json({ error: 'Failed to log mood' });
  }
});

router.get('/today', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = new Date().toISOString().split('T')[0];

    const mood = await Mood.findOne({ userId, date: today });

    res.json({ mood: mood || null, date: today });
  } catch (error) {
    console.error('Get today mood error:', error);
    res.status(500).json({ error: 'Failed to get today mood' });
  }
});

router.get('/year/:year', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const year = req.params.year;

    const moods = await Mood.find({
      userId,
      date: { $regex: `^${year}` }
    }).sort({ date: 1 });

    const moodMap = {};
    moods.forEach(m => {
      moodMap[m.date] = m.mood;
    });

    const stats = {
      'A+': 0,
      'A': 0,
      'B': 0,
      'C': 0,
      'D': 0,
      'F': 0
    };

    moods.forEach(m => {
      if (stats.hasOwnProperty(m.mood)) {
        stats[m.mood]++;
      }
    });

    const totalDays = moods.length;
    const percentages = {};
    Object.keys(stats).forEach(key => {
      percentages[key] = totalDays > 0 ? ((stats[key] / totalDays) * 100).toFixed(2) : '0.00';
    });

    res.json({ 
      year, 
      moods: moodMap, 
      stats,
      percentages,
      totalDays
    });
  } catch (error) {
    console.error('Get year moods error:', error);
    res.status(500).json({ error: 'Failed to get year moods' });
  }
});

module.exports = router;
