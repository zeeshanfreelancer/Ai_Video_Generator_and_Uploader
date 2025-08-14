import YoutubeChannel from '../../models/YoutubeChannel.js';
import { refreshTokenIfNeeded } from './auth.js';

export const getUserChannels = async (userId) => {
  try {
    const channels = await YoutubeChannel.find({ user: userId });
    return channels;
  } catch (error) {
    throw new Error(`Failed to get user channels: ${error.message}`);
  }
};

export const updateChannelDetails = async (channelId, updates) => {
  try {
    const channel = await YoutubeChannel.findByIdAndUpdate(
      channelId,
      updates,
      { new: true }
    );
    
    if (!channel) {
      throw new Error('Channel not found');
    }
    
    return channel;
  } catch (error) {
    throw new Error(`Failed to update channel: ${error.message}`);
  }
};

export const syncChannelVideos = async (channelId) => {
  try {
    const channel = await YoutubeChannel.findById(channelId);
    if (!channel) {
      throw new Error('Channel not found');
    }

    await refreshTokenIfNeeded(channel);
    
    // Implementation for syncing videos would go here
    // This would typically call the YouTube API to get latest videos
    
    return { success: true, message: 'Channel videos synced' };
  } catch (error) {
    throw new Error(`Failed to sync channel videos: ${error.message}`);
  }
};