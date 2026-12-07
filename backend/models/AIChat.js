import mongoose from 'mongoose';

const aiChatSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    response: {
      type: String,
      required: true,
    },
    recommendedFoods: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Food',
      },
    ],
  },
  {
    timestamps: true,
  }
);

aiChatSchema.index({ user: 1, createdAt: -1 });

const AIChat = mongoose.model('AIChat', aiChatSchema);
export default AIChat;

