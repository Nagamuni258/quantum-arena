// C:\Users\nagam\OneDrive\Desktop\fitai prj\backend\src\models\FormAnalysis.js
import mongoose from 'mongoose';

const poseLandmarkSchema = new mongoose.Schema({
  jointName: {
    type: String,
    required: true,
    enum: [
      'nose', 'left_eye', 'right_eye', 'left_ear', 'right_ear',
      'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
      'left_wrist', 'right_wrist', 'left_hip', 'right_hip',
      'left_knee', 'right_knee', 'left_ankle', 'right_ankle',
      'left_heel', 'right_heel', 'left_foot_index', 'right_foot_index'
    ],
  },
  x: { type: Number, required: true }, // Normalized 0-1
  y: { type: Number, required: true }, // Normalized 0-1
  z: { type: Number, default: 0 }, // Depth, normalized
  visibility: { type: Number, required: true, min: 0, max: 1 }, // Confidence 0-1
}, { _id: false });

const formAnalysisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  workoutLogId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ActivityLog',
    required: true,
    index: true,
  },
  exerciseType: {
    type: String,
    required: true,
    enum: ['squat', 'push_up', 'lunge', 'plank', 'bicep_curl', 'deadlift', 'bench_press', 'overhead_press', 'row', 'other'],
  },
  repNumber: { type: Number, required: true, min: 1 },
  // Form scoring
  formScore: { type: Number, required: true, min: 0, max: 100 },
  // Detailed scores
  scores: {
    depth: { type: Number, min: 0, max: 100 }, // For squats, lunges
    alignment: { type: Number, min: 0, max: 100 }, // Joint alignment
    stability: { type: Number, min: 0, max: 100 }, // Core/body stability
    tempo: { type: Number, min: 0, max: 100 }, // Controlled movement
    rangeOfMotion: { type: Number, min: 0, max: 100 }, // Full ROM
    symmetry: { type: Number, min: 0, max: 100 }, // Left/right symmetry
  },
  // Feedback
  feedbackText: { type: String, required: true },
  feedbackSummary: String, // Short summary for notifications
  // Detected issues
  issues: [{
    joint: String,
    issue: String, // e.g., "knee_valgus", "rounded_back", "hip_shift"
    severity: { type: String, enum: ['minor', 'moderate', 'major'] },
    description: String,
    correction: String,
  }],
  // Pose landmarks (key frames)
  poseLandmarks: [poseLandmarkSchema],
  // Video/frame reference
  videoUrl: String,
  frameTimestamp: Number, // ms in video
  // Model info
  modelVersion: { type: String, default: 'mediapipe_v1' },
  confidence: { type: Number, min: 0, max: 1 }, // Overall detection confidence
  // Processing
  processingTimeMs: Number,
  // User interaction
  wasDismissed: { type: Boolean, default: false },
  wasHelpful: { type: Boolean, default: null }, // null = not rated, true/false = rated
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
formAnalysisSchema.index({ userId: 1, createdAt: -1 });
formAnalysisSchema.index({ workoutLogId: 1, exerciseType: 1, repNumber: 1 });
formAnalysisSchema.index({ userId: 1, exerciseType: 1, createdAt: -1 });

// Virtual for user
formAnalysisSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for workout log
formAnalysisSchema.virtual('workoutLog', {
  ref: 'ActivityLog',
  localField: 'workoutLogId',
  foreignField: '_id',
  justOne: true,
});

// Method to get overall form grade
formAnalysisSchema.methods.getFormGrade = function() {
  const score = this.formScore;
  if (score >= 90) return { grade: 'A', label: 'Excellent', color: 'emerald' };
  if (score >= 80) return { grade: 'B', label: 'Good', color: 'green' };
  if (score >= 70) return { grade: 'C', label: 'Fair', color: 'amber' };
  if (score >= 60) return { grade: 'D', label: 'Needs Work', color: 'orange' };
  return { grade: 'F', label: 'Poor', color: 'red' };
};

// Method to get top issues to fix
formAnalysisSchema.methods.getTopIssues = function(limit = 3) {
  const severityOrder = { major: 3, moderate: 2, minor: 1 };
  return this.issues
    .sort((a, b) => severityOrder[b.severity] - severityOrder[a.severity])
    .slice(0, limit);
};

// Static method to get exercise form trends
formAnalysisSchema.statics.getExerciseTrends = async function(userId, exerciseType, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const analyses = await this.find({
    userId,
    exerciseType,
    createdAt: { $gte: startDate },
  }).sort({ createdAt: 1 }).lean();

  if (analyses.length === 0) return null;

  return {
    exerciseType,
    totalRepsAnalyzed: analyses.length,
    averageScore: Math.round(analyses.reduce((sum, a) => sum + a.formScore, 0) / analyses.length),
    bestScore: Math.max(...analyses.map(a => a.formScore)),
    worstScore: Math.min(...analyses.map(a => a.formScore)),
    trend: analyses.map(a => ({
      date: a.createdAt,
      score: a.formScore,
      repNumber: a.repNumber,
    })),
    commonIssues: this.getCommonIssues(analyses),
    scoreBreakdown: {
      depth: Math.round(analyses.reduce((sum, a) => sum + (a.scores?.depth || 0), 0) / analyses.length),
      alignment: Math.round(analyses.reduce((sum, a) => sum + (a.scores?.alignment || 0), 0) / analyses.length),
      stability: Math.round(analyses.reduce((sum, a) => sum + (a.scores?.stability || 0), 0) / analyses.length),
      tempo: Math.round(analyses.reduce((sum, a) => sum + (a.scores?.tempo || 0), 0) / analyses.length),
      rangeOfMotion: Math.round(analyses.reduce((sum, a) => sum + (a.scores?.rangeOfMotion || 0), 0) / analyses.length),
      symmetry: Math.round(analyses.reduce((sum, a) => sum + (a.scores?.symmetry || 0), 0) / analyses.length),
    },
  };
};

// Static method to get common issues across analyses
formAnalysisSchema.statics.getCommonIssues = function(analyses) {
  const issueCounts = {};

  analyses.forEach(analysis => {
    analysis.issues?.forEach(issue => {
      const key = `${issue.joint}:${issue.issue}`;
      if (!issueCounts[key]) {
        issueCounts[key] = { count: 0, joint: issue.joint, issue: issue.issue, corrections: new Set() };
      }
      issueCounts[key].count++;
      if (issue.correction) issueCounts[key].corrections.add(issue.correction);
    });
  });

  return Object.values(issueCounts)
    .sort((a, b) => b.count - a.count)
    .map(item => ({
      joint: item.joint,
      issue: item.issue,
      count: item.count,
      corrections: Array.from(item.corrections),
    }));
};

// Static method to get overall form stats for user
formAnalysisSchema.statics.getUserFormStats = async function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: '$exerciseType',
        count: { $sum: 1 },
        avgScore: { $avg: '$formScore' },
        bestScore: { $max: '$formScore' },
        avgDepth: { $avg: '$scores.depth' },
        avgAlignment: { $avg: '$scores.alignment' },
        avgStability: { $avg: '$scores.stability' },
        avgTempo: { $avg: '$scores.tempo' },
        avgROM: { $avg: '$scores.rangeOfMotion' },
        avgSymmetry: { $avg: '$scores.symmetry' },
      },
    },
    { $sort: { count: -1 } },
  ]);

  return stats.map(s => ({
    exerciseType: s._id,
    repsAnalyzed: s.count,
    averageScore: Math.round(s.avgScore),
    bestScore: s.bestScore,
    scoreBreakdown: {
      depth: Math.round(s.avgDepth || 0),
      alignment: Math.round(s.avgAlignment || 0),
      stability: Math.round(s.avgStability || 0),
      tempo: Math.round(s.avgTempo || 0),
      rangeOfMotion: Math.round(s.avgROM || 0),
      symmetry: Math.round(s.avgSymmetry || 0),
    },
  }));
};

export const FormAnalysis = mongoose.model('FormAnalysis', formAnalysisSchema);
export default FormAnalysis;